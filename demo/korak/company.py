import logging
from typing import ClassVar

from django import forms
from django.contrib import messages
from django.db import transaction
from django.http import Http404, HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import path
from django.utils import timezone
from django.views.decorators.http import require_http_methods, require_safe

from .mentoring import remaining_reviews
from .models import Application, Mentor, Note, Offer

logger = logging.getLogger("django.korak.company")


class OfferForm(forms.ModelForm):
    mode = forms.ChoiceField(
        label="Način prijave",
        choices=[("open", "Odmah rezerviši mesto"), ("selective", "Izbor po rešenju")],
    )
    art = forms.ChoiceField(
        label="Ilustracija",
        choices=[
            ("web", "Veb"),
            ("game", "Igra"),
            ("qa", "Testiranje softvera"),
            ("studio", "Studio"),
        ],
    )

    class Meta:
        model = Offer
        fields = (
            "kind",
            "title",
            "topic",
            "art",
            "description",
            "location",
            "schedule",
            "eligibility",
            "deadline",
            "benefit",
            "pairs",
            "capacity",
            "mentor",
            "question",
            "criteria",
            "decision",
        )
        labels: ClassVar = {
            "kind": "Vrsta prilike",
            "title": "Naziv",
            "topic": "Oblast",
            "description": "Šta će učenici raditi?",
            "location": "Lokacija ili onlajn",
            "schedule": "Termin i trajanje",
            "eligibility": "Ko može da se prijavi?",
            "deadline": "Rok za prijavu (Beograd)",
            "benefit": "Šta nudite? Navedite nagrade, naknadu, troškove i uslove.",
            "pairs": "Dozvoli i prijave u paru",
            "capacity": "Broj mesta",
            "mentor": "Mentor za prihvaćene prijave",
            "question": "Kratak zadatak za učenike",
            "criteria": "Kako birate rešenja?",
            "decision": "Kada objavljujete odluku?",
        }
        widgets: ClassVar = {
            "deadline": forms.DateTimeInput(attrs={"type": "datetime-local"}),
            "description": forms.Textarea(attrs={"rows": 3}),
            "question": forms.Textarea(attrs={"rows": 3}),
            "capacity": forms.NumberInput(attrs={"min": 1}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        field = self.fields["mentor"]
        field.queryset = Mentor.objects.filter(company=self.instance.company)
        field.label_from_instance = lambda mentor: f"{mentor.name} · {mentor.specialty}"
        field.required = False

    def clean_deadline(self):
        deadline = self.cleaned_data["deadline"]
        if deadline <= timezone.now():
            raise forms.ValidationError("Izaberi rok u budućnosti.")
        return deadline

    def clean_capacity(self):
        value = self.cleaned_data["capacity"]
        if value < 1:
            raise forms.ValidationError("Potrebno je bar jedno mesto.")
        return value

    def clean(self):
        data = super().clean()
        if data.get("mode") == "open":
            data.update(mentor=None, question="", criteria="", decision="")
        else:
            for name in ("mentor", "question", "criteria", "decision"):
                if not data.get(name) and name not in self.errors:
                    self.add_error(name, "Obavezno za izbor po rešenju.")
            if mentor := data.get("mentor"):
                free = remaining_reviews(mentor)
                if data.get("capacity", 0) > free:
                    self.add_error(
                        "capacity", f"Broj slobodnih mentorskih pregleda je {free}."
                    )
        return data


def current_company(request):
    company = request.company
    if not company or (
        request.method == "POST" and request.POST.get("actor") != str(company.pk)
    ):
        raise Http404
    return company


@require_safe
def dashboard(request):
    company = current_company(request)
    offers = Offer.objects.filter(company=company).order_by("-pk")
    for offer in offers:
        offer.inbox = (
            offer.applications.exclude(status__in=["invited", "withdrawn"])
            .select_related("student", "partner")
            .order_by("-pk")
        )
    return render(request, "company.html", {"offers": offers})


@require_http_methods(["GET", "POST"])
def publish(request):
    company = current_company(request)
    form = OfferForm(
        request.POST if request.method == "POST" else None,
        instance=Offer(company=company),
    )
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Prilika je objavljena.")
        return redirect("company")
    return render(request, "company_new.html", {"form": form})


def update_application(request, entry):
    action = request.POST.get("action")
    if action == "deliver" and entry.status in ("accepted", "registered"):
        entry.delivered = True
        entry.save(update_fields=["delivered"])
        messages.success(request, "Ispunjenje ponude je zabeleženo.")
        return redirect("company")
    if entry.status != "submitted" or not entry.offer.selective:
        messages.warning(request, "Prijava više ne čeka odluku.")
        return redirect("company")
    if action == "review":
        entry.reviewed = True
        entry.save(update_fields=["reviewed"])
        return redirect("company_review", pk=entry.pk)
    if not entry.reviewed or action not in ("accept", "decline"):
        return HttpResponseBadRequest("Prvo pregledaj rešenje.")

    feedback = request.POST.get("feedback", "").strip()
    if len(feedback) > 300 or (action == "decline" and not feedback):
        messages.error(request, "Napiši kratak savet učenicima, do 300 znakova.")
        return redirect("company_review", pk=entry.pk)
    if action == "accept":
        mentor = get_object_or_404(
            Mentor.objects.select_for_update(),
            pk=entry.offer.mentor_id,
            company=request.company,
        )
        if not entry.offer.remaining or remaining_reviews(mentor) <= 0:
            messages.error(
                request, "Nema slobodnog mesta ili termina. Prijava još čeka odluku."
            )
            return redirect("company_review", pk=entry.pk)
    entry.status = "accepted" if action == "accept" else "declined"
    entry.feedback = feedback
    entry.save(update_fields=["status", "feedback"])
    messages.success(request, "Odluka je vidljiva učenicima.")
    return redirect("company")


@require_http_methods(["GET", "POST"])
def review(request, pk):
    company = current_company(request)
    inbox = Application.objects.filter(offer__company=company).exclude(
        status__in=["invited", "withdrawn"]
    )
    entry = get_object_or_404(inbox, pk=pk)
    if request.method == "POST":
        with transaction.atomic():
            # Same lock order as student withdrawals. Lock the mentor only on acceptance.
            offer = Offer.objects.select_for_update().get(pk=entry.offer_id)
            entry = get_object_or_404(inbox.select_for_update(), pk=pk)
            entry.offer = offer
            return update_application(request, entry)

    notes = []
    if entry.status == "submitted" and entry.reviewed:
        permitted = []
        if entry.share_notes:
            permitted.append(entry.student_id)
        if entry.partner_notes and entry.partner_id:
            permitted.append(entry.partner_id)
        notes = list(
            Note.objects.filter(student_id__in=permitted)
            .exclude(application=entry)
            .select_related(
                "student", "application__offer__mentor", "application__offer__company"
            )
            .order_by("-created")
        )
        if notes:
            logger.info(
                "Notes read company=%s application=%s count=%s",
                company.pk,
                pk,
                len(notes),
            )
    return render(request, "company_review.html", {"entry": entry, "notes": notes})


urlpatterns = [
    path("company/", dashboard, name="company"),
    path("company/new/", publish, name="company_new"),
    path("company/review/<int:pk>/", review, name="company_review"),
]
