from typing import ClassVar

from django import forms
from django.contrib import messages
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import path
from django.utils import timezone
from django.views.decorators.http import (
    require_http_methods,
    require_POST,
    require_safe,
)

from .company import current_company
from .discovery import current_student
from .mentoring import remaining_reviews
from .models import Application, Company, Competition, Mentor, Project, Student
from .student import posted_id


class PitchForm(forms.ModelForm):
    class Meta:
        model = Project
        fields = ("title", "body", "idea_question")
        labels: ClassVar = {
            "title": "Naziv ideje",
            "body": "Ko ima problem i kako bi ga rešio?",
            "idea_question": "Šta želiš da pitaš kompaniju?",
        }
        widgets: ClassVar = {
            "title": forms.TextInput(attrs={"placeholder": "Mapa moje škole"}),
            "body": forms.Textarea(
                attrs={
                    "rows": 5,
                    "maxlength": 1200,
                    "placeholder": "Novi učenici teško pronalaze učionice. Napravio bih…",
                }
            ),
            "idea_question": forms.Textarea(
                attrs={
                    "rows": 2,
                    "placeholder": "Kako da proverim da li je mapa dovoljno jasna?",
                }
            ),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["idea_question"].required = True

    def clean_body(self):
        value = self.cleaned_data["body"]
        if len(value) > 1200:
            raise forms.ValidationError("Opiši ideju u najviše 1.200 znakova.")
        return value


class CompetitionForm(forms.ModelForm):
    class Meta:
        model = Competition
        fields = ("title", "topic", "criteria", "reward", "deadline")
        labels: ClassVar = {
            "title": "Naziv takmičenja",
            "topic": "Tema (ostavi prazno za sve ideje)",
            "criteria": "Po čemu biraš pobednika?",
            "reward": "Nagrada za pobednika",
            "deadline": "Rok za prijavu (Beograd)",
        }
        widgets: ClassVar = {
            "criteria": forms.Textarea(attrs={"rows": 3}),
            "deadline": forms.DateTimeInput(attrs={"type": "datetime-local"}),
        }

    def clean_deadline(self):
        deadline = self.cleaned_data["deadline"]
        if deadline <= timezone.now():
            raise forms.ValidationError("Izaberi rok u budućnosti.")
        return deadline


def my_projects(student):
    return (
        Project.objects.filter(student=student)
        .exclude(idea_question="")
        .order_by("-pk")
    )


def submissions():
    return (
        Application.objects.ideas()
        .select_related(
            "project", "student", "idea_company", "idea_mentor", "competition"
        )
        .order_by("-pk")
    )


def open_contests():
    return (
        Competition.objects.filter(closed_early=False, deadline__gt=timezone.now())
        .select_related("company")
        .order_by("deadline", "pk")
    )


def reviewers(company):
    mentors = list(Mentor.objects.filter(company=company))
    for mentor in mentors:
        mentor.free = remaining_reviews(mentor)
    return mentors


@require_safe
def ideas(request):
    if request.company:
        company = current_company(request)
        return render(
            request,
            "ideas_company.html",
            {
                "contests": Competition.objects.filter(company=company).order_by("-pk"),
                "entries": submissions().filter(idea_company=company, competition=None),
                "reviewers": reviewers(company),
            },
        )
    student = current_student(request)
    pitches = list(my_projects(student))
    by_project = {pitch.pk: [] for pitch in pitches}
    entered = set()
    for entry in submissions().filter(student=student):
        by_project[entry.project_id].append(entry)
        if entry.competition_id:
            entered.add(entry.competition_id)
    companies = list(Company.objects.all())
    for pitch in pitches:
        pitch.requests = by_project[pitch.pk]
        contacted = {e.idea_company_id for e in pitch.requests if not e.competition_id}
        pitch.recipients = [c for c in companies if c.pk not in contacted]
    return render(
        request,
        "ideas.html",
        {
            "pitches": pitches,
            "contests": open_contests(),
            "entered": entered,
        },
    )


def submit_idea(request, project, *, company=None, contest=None):
    # Callers lock the student before checking duplicates, then the competition.
    if contest:
        contest = Competition.objects.select_for_update().get(pk=contest.pk)
        if contest.closed:
            messages.warning(
                request, "Prijave su zatvorene. Ideja ostaje u portfoliju."
            )
            return
        company = contest.company
    criteria = {"student": request.student, "competition": contest}
    if not contest:
        criteria.update(project=project, idea_company=company)
    if Application.objects.ideas().filter(**criteria).exists():
        messages.info(request, "Ova prijava je već poslata.")
        return
    Application.objects.create(
        student=request.student,
        project=project,
        idea_company=company,
        competition=contest,
        answer=project.body,
    )
    messages.success(request, f"Ideja je poslata kompaniji {company.name}.")


@require_http_methods(["GET", "POST"])
def pitch(request, competition_id=None):
    student = current_student(request)
    contest = (
        get_object_or_404(Competition, pk=competition_id) if competition_id else None
    )
    form = PitchForm(request.POST if request.method == "POST" else None)
    if request.method == "POST" and form.is_valid():
        with transaction.atomic():
            Student.objects.select_for_update().get(pk=student.pk)
            project, _ = Project.objects.get_or_create(
                student=student, **form.cleaned_data
            )
            recipient = request.POST.get("company")
            if contest:
                submit_idea(request, project, contest=contest)
            elif recipient:
                company = get_object_or_404(Company, pk=posted_id(recipient))
                submit_idea(request, project, company=company)
            else:
                messages.success(request, "Ideja je sačuvana samo za tebe.")
        return redirect("ideas")
    return render(
        request,
        "pitch.html",
        {
            "form": form,
            "contest": contest,
            "request_company": request.POST.get("company"),
        },
    )


@require_POST
@transaction.atomic
def send(request, pk):
    student = current_student(request)
    Student.objects.select_for_update().get(pk=student.pk)
    project = get_object_or_404(my_projects(student), pk=pk)
    company = get_object_or_404(Company, pk=posted_id(request.POST.get("company")))
    submit_idea(request, project, company=company)
    return redirect("ideas")


@require_http_methods(["GET", "POST"])
def publish(request):
    company = current_company(request)
    form = CompetitionForm(
        request.POST if request.method == "POST" else None,
        instance=Competition(company=company),
    )
    if request.method == "POST" and form.is_valid():
        contest = form.save()
        messages.success(request, "Takmičenje je objavljeno u delu Ideje.")
        return redirect("competition", pk=contest.pk)
    return render(request, "competition_new.html", {"form": form})


@require_http_methods(["GET", "POST"])
def competition(request, pk):
    if request.company:
        contest = get_object_or_404(
            Competition, pk=pk, company=current_company(request)
        )
        if request.method == "POST":
            return judge(request, contest.pk)
        context = {
            "entries": submissions().filter(competition=contest),
            "reviewers": reviewers(request.company),
        }
    else:
        student = current_student(request)
        contest = get_object_or_404(
            Competition.objects.select_related("company"), pk=pk
        )
        if request.method == "POST":
            with transaction.atomic():
                Student.objects.select_for_update().get(pk=student.pk)
                project = get_object_or_404(
                    my_projects(student), pk=posted_id(request.POST.get("project"))
                )
                submit_idea(request, project, contest=contest)
            return redirect("ideas")
        context = {
            "pitches": my_projects(student),
            "mine": contest.entries.filter(student=student).first(),
        }
    return render(request, "competition.html", {"contest": contest, **context})


@transaction.atomic
def judge(request, pk):
    contest = get_object_or_404(
        Competition.objects.select_for_update(), pk=pk, company=request.company
    )
    action = request.POST.get("action")
    if action == "close" and not contest.closed:
        contest.closed_early = True
        contest.save(update_fields=["closed_early"])
        messages.success(request, "Prijave su zatvorene. Izaberi pobednika.")
    elif action == "winner" and contest.closed and not contest.winner_id:
        contest.winner = get_object_or_404(
            contest.entries,
            pk=posted_id(request.POST.get("entry")),
            idea_company=request.company,
        )
        contest.save(update_fields=["winner"])
        messages.success(request, "Rezultat je vidljiv učesnicima.")
    else:
        messages.warning(
            request, "Proveri da li su prijave zatvorene i pobednik već izabran."
        )
    return redirect("competition", pk=pk)


@require_POST
@transaction.atomic
def review(request, pk):
    company = current_company(request)
    entry = get_object_or_404(
        Application.objects.ideas().select_for_update(), pk=pk, idea_company=company
    )
    back = (
        redirect("competition", pk=entry.competition_id)
        if entry.competition_id
        else redirect("ideas")
    )
    if entry.status == "accepted":
        messages.info(request, "Mentor je već dodeljen.")
        return back
    feedback = request.POST.get("feedback", "").strip()
    if not 0 < len(feedback) <= 300:
        messages.error(request, "Napiši kratak savet do 300 znakova.")
        return back
    mentor_id = request.POST.get("mentor")
    if mentor_id:
        mentor = get_object_or_404(
            Mentor.objects.select_for_update(), pk=posted_id(mentor_id), company=company
        )
        if not remaining_reviews(mentor):
            messages.warning(
                request, "Mentor nema slobodnih termina. Možeš poslati samo savet."
            )
            return back
        entry.idea_mentor = mentor
        entry.status = "accepted"
    else:
        entry.status = "feedback"
    entry.feedback = feedback
    entry.save(update_fields=["feedback", "idea_mentor", "status"])
    messages.success(request, "Odgovor je poslat učeniku.")
    return back


urlpatterns = [
    path("ideas/", ideas, name="ideas"),
    path("ideas/new/", pitch, name="pitch"),
    path("ideas/<int:pk>/send/", send, name="idea_send"),
    path("ideas/review/<int:pk>/", review, name="idea_review"),
    path("ideas/competitions/new/", publish, name="competition_new"),
    path("ideas/competitions/<int:pk>/", competition, name="competition"),
    path(
        "ideas/competitions/<int:competition_id>/enter/",
        pitch,
        name="competition_pitch",
    ),
]
