from django.contrib import messages
from django.db import transaction
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import path
from django.views.decorators.http import require_http_methods

from .discovery import current_student
from .models import Application, Note, Offer, Project, Student


def shareable_projects(student):
    # Joint projects need separate teammate permission, outside this demo.
    return Project.objects.filter(student=student, application__partner__isnull=True)


def posted_id(value):
    if not value or not value.isdecimal() or len(value) > 18:
        raise Http404
    return int(value)


def past_notes(student):
    return (
        Note.objects.filter(student=student)
        .select_related("application__offer__company", "application__offer__mentor")
        .defer("body")
    )


def publish_entry(entry):
    entry.status = "submitted" if entry.offer.selective else "registered"
    entry.save()
    if entry.offer.selective:
        for member in entry.members:
            Project.objects.create(
                student=member,
                application=entry,
                title=entry.offer.title,
                body=entry.answer,
                contribution=entry.contribution
                if member == entry.student
                else entry.partner_contribution,
            )


def availability(offer, pair):
    if offer.closed:
        return "Rok za prijavu je prošao."
    remaining = offer.remaining
    if not remaining:
        return "Sva mesta su popunjena."
    if pair and not offer.selective and remaining < 2:
        return "Ostalo je samo jedno mesto. Za par su potrebna dva."


@transaction.atomic
def submit(request, pk):
    # Every entry and confirmation for this offer shares the same capacity lock.
    offer = get_object_or_404(Offer.objects.select_for_update(), pk=pk)
    student, data = request.student, request.POST
    entries = offer.applications.all()
    if entries.for_student(student).exists():
        messages.info(request, "Ova prilika je već među tvojim prijavama.")
        return
    partner_id = data.get("partner")
    error = availability(offer, bool(partner_id))
    if error:
        return error
    entry = Application(offer=offer, student=student)
    if partner_id:
        if not offer.pairs:
            raise Http404
        entry.partner = get_object_or_404(
            Student.objects.exclude(pk=student.pk), pk=posted_id(partner_id)
        )
        if entries.for_student(entry.partner).exists():
            return "Ta osoba već ima prijavu ili poziv. Izaberi nekog drugog."
    if offer.selective:
        entry.answer = data.get("answer", "").strip()
        if not 0 < len(entry.answer) <= 1200:
            return "Upiši odgovor do 1.200 znakova."
        if partner_id:
            entry.contribution = data.get("contribution", "").strip()
            if not 0 < len(entry.contribution) <= 200:
                return "Opiši svoj doprinos u najviše 200 znakova."
        project_id = data.get("project")
        if project_id:
            entry.project = get_object_or_404(
                shareable_projects(student), pk=posted_id(project_id)
            )
        entry.share_notes = data.get("notes") == "yes"
    if partner_id:
        entry.status = "invited"
        entry.save()
        messages.success(
            request,
            f"Poziv je poslat. {entry.partner.name} ga može potvrditi u delu Moje prijave.",
        )
    else:
        publish_entry(entry)


@require_http_methods(["GET", "POST"])
def apply(request, pk):
    current_student(request)
    error = None
    if request.method == "POST":
        if request.POST.get("action") != "submit":
            raise Http404
        error = submit(request, pk)
        if not error:
            return redirect("applications")
    offer = get_object_or_404(Offer.objects.select_related("company", "mentor"), pk=pk)
    student = request.student
    return render(
        request,
        "apply.html",
        {
            "offer": offer,
            "entry": offer.applications.for_student(student).first(),
            "partners": Student.objects.exclude(pk=student.pk),
            "projects": shareable_projects(student).order_by("-pk"),
            "notes": past_notes(student),
            "data": request.POST,
            "error": error,
            "closed": availability(offer, False),
        },
    )


@transaction.atomic
def change_entry(request):
    student, data = request.student, request.POST
    entries = Application.objects.opportunities().for_student(student)
    pk = posted_id(data.get("entry"))
    offer_id = get_object_or_404(entries, pk=pk).offer_id
    offer = Offer.objects.select_for_update().get(pk=offer_id)
    entry = get_object_or_404(entries.select_for_update(), pk=pk)
    entry.offer = offer
    action = data.get("action")
    partner = entry.partner == student
    if entry.status == "invited":
        if action == "confirm" and partner:
            error = availability(offer, True)
            if error:
                return error
            if offer.selective:
                entry.partner_contribution = data.get("contribution", "").strip()
                if not 0 < len(entry.partner_contribution) <= 200:
                    return "Opiši svoj doprinos u najviše 200 znakova."
                entry.partner_notes = data.get("notes") == "yes"
            publish_entry(entry)
            return
        if action == ("decline" if partner else "cancel"):
            # An unconfirmed invitation isn't a submission. Either student can retry.
            if offer.selective:
                Project.objects.create(
                    student=entry.student,
                    title=offer.title,
                    body=entry.answer,
                    contribution=entry.contribution,
                )
            entry.delete()
            messages.info(
                request, "Poziv je zatvoren. Možeš da se prijaviš samostalno."
            )
            return
    elif action == "notes" and entry.status == "submitted":
        field = "partner_notes" if partner else "share_notes"
        setattr(entry, field, data.get("notes") == "yes")
        entry.save(update_fields=[field])
        messages.success(request, "Pristup beleškama je ažuriran.")
        return
    elif action == "withdraw" and entry.active and not entry.delivered:
        if entry.proposals.filter(status="confirmed").exists():
            return "Za otkazivanje potvrđenog sastanka obrati se koordinatoru."
        entry.proposals.filter(status="pending").update(status="unavailable")
        entry.status = "withdrawn"
        entry.save(update_fields=["status"])
        return
    return "Ova radnja više nije dostupna. Proveri stanje prijave."


@require_http_methods(["GET", "POST"])
def applications(request):
    current_student(request)
    if request.method == "POST":
        error = change_entry(request)
        if error:
            messages.error(request, error)
        return redirect("applications")
    student = request.student
    entries = (
        Application.objects.opportunities()
        .for_student(student)
        .select_related("offer__company", "offer__mentor", "student", "partner")
        .order_by("-pk")
    )
    for entry in entries:
        entry.my_notes = (
            entry.partner_notes if student == entry.partner else entry.share_notes
        )
        if entry.status == "invited":
            entry.blocked = availability(entry.offer, True)
        entry.can_withdraw = (
            entry.status in ("registered", "submitted", "accepted")
            and not entry.delivered
            and not entry.proposals.filter(status="confirmed").exists()
        )
    return render(
        request,
        "applications.html",
        {
            "entries": entries,
            "notes": past_notes(student),
        },
    )


urlpatterns = [
    path("apply/<int:pk>/", apply, name="apply"),
    path("applications/", applications, name="applications"),
]
