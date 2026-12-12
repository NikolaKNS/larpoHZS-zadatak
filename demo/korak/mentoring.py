from django.contrib import messages
from django.db import transaction
from django.http import Http404, HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import path
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from .models import Application, Mentor, Message, Note, Proposal, Slot


def available_slots(mentor):
    taken = Proposal.objects.filter(status="confirmed", slot__mentor=mentor)
    return (
        Slot.objects.filter(mentor=mentor, start__gt=timezone.now())
        .exclude(pk__in=taken.values("slot_id"))
        .order_by("start")
    )


def remaining_reviews(mentor):
    """Count places for new entries. Lock the mentor first when reserving one."""
    confirmed = Proposal.objects.filter(status="confirmed", slot__mentor=mentor)
    reserved = (
        Application.objects.with_mentor(mentor)
        .filter(status="accepted")
        .exclude(proposals__status="confirmed")
    )
    free = min(mentor.capacity - confirmed.count(), available_slots(mentor).count())
    return max(0, free - reserved.count())


def assigned_applications():
    return Application.objects.filter(status="accepted").select_related(
        "student", "partner", "offer__mentor", "idea_mentor", "project"
    )


@require_http_methods(["GET", "POST"])
def mentor(request):
    if not request.mentor:
        raise Http404
    assigned = assigned_applications().with_mentor(request.mentor)
    if request.method == "POST":
        data = request.POST
        if (
            data.get("actor") != f"mentor:{request.mentor.pk}"
            or data.get("action") not in ("accept", "decline")
            or not data.get("proposal", "").isdecimal()
        ):
            return HttpResponseBadRequest("Proveri predlog i osveži stranicu.")
        with transaction.atomic():
            # Serialize mentor decisions with withdrawals and slot requests.
            application = get_object_or_404(
                assigned.select_for_update(of=("self",)),
                proposals__pk=data["proposal"],
            )
            proposal = get_object_or_404(
                application.proposals, pk=data["proposal"], slot__mentor=request.mentor
            )
            result = proposal.decide(data["action"] == "accept")
        if result == "confirmed":
            return redirect("mentoring", pk=application.pk)
        if result == "declined":
            messages.success(request, "Učenici mogu da predlože drugi termin.")
        else:
            messages.warning(request, "Predlog više nije dostupan.")
        return redirect("mentor")

    bookings = (
        Proposal.objects.filter(
            application__in=assigned,
            slot__mentor=request.mentor,
            status__in=["pending", "confirmed"],
        )
        .select_related(
            "application__offer", "application__student", "application__partner", "slot"
        )
        .order_by("-status", "slot__start")
    )
    return render(request, "mentor.html", {"bookings": bookings})


def propose_time(request, application, slot_id):
    if not slot_id.isdecimal():
        return HttpResponseBadRequest("Izaberi termin.")
    mentor = Mentor.objects.select_for_update().get(pk=application.mentor.pk)
    slot = available_slots(mentor).filter(pk=slot_id).first()
    taken = Proposal.objects.filter(status="confirmed", slot__mentor=mentor)
    if not slot or taken.count() >= mentor.capacity:
        messages.warning(request, "Termin više nije dostupan. Izaberi drugi termin.")
    else:
        application.proposals.create(
            team=application.student.name[:24],
            slot=slot,
            draft={"answer": application.answer},
        )
    return redirect("mentoring", pk=application.pk)


def room_action(request, application, booking, replied):
    data = request.POST
    action = data.get("action")
    body = data.get("body", "").strip()
    if action == "message" and 0 < len(body) <= 600:
        Message.objects.create(
            room=booking, from_mentor=bool(request.mentor), body=body
        )
    elif action == "revise" and request.student and replied and not booking.revision:
        answer = data.get("answer", "").strip()
        reason = data.get("reason", "").strip()
        if not (0 < len(answer) <= 1200 and 0 < len(reason) <= 240):
            return HttpResponseBadRequest("Unesi rešenje i obrazloženje.")
        if answer == booking.draft["answer"]:
            messages.warning(request, "Prvo izmeni rešenje.")
        else:
            booking.revision = {"answer": answer, "reason": reason}
            booking.save(update_fields=["revision"])
            application.projects.update(revision=answer)
    elif (
        action == "note"
        and request.mentor
        and booking.revision
        and 0 < len(body) <= 300
    ):
        student = next(
            (s for s in application.members if str(s.pk) == data.get("member")), None
        )
        if not student:
            raise Http404
        Note.objects.get_or_create(
            student=student, application=application, defaults={"body": body}
        )
    else:
        return HttpResponseBadRequest("Proveri unos i osveži stranicu.")
    return redirect("mentoring", pk=application.pk)


@require_http_methods(["GET", "POST"])
@transaction.atomic
def mentoring(request, pk):
    applications = assigned_applications()
    if request.student:
        applications = applications.for_student(request.student)
    elif request.mentor:
        applications = applications.with_mentor(request.mentor)
    else:
        raise Http404
    if request.method == "POST":
        actor = (
            str(request.student.pk)
            if request.student
            else f"mentor:{request.mentor.pk}"
        )
        if request.POST.get("actor") != actor:
            raise Http404
        applications = applications.select_for_update(of=("self",))
    application = get_object_or_404(applications, pk=pk)
    coach = application.mentor
    bookings = application.proposals.filter(slot__mentor=coach)
    booking = (
        bookings.filter(status__in=["pending", "confirmed"])
        .select_related("slot")
        .first()
    )
    confirmed = booking and booking.status == "confirmed"
    if request.mentor and not confirmed:
        raise Http404
    if booking and not confirmed and booking.slot.start <= timezone.now():
        bookings.filter(pk=booking.pk, status="pending").update(status="unavailable")
        booking = None

    context = {"application": application, "coach": coach, "booking": booking}
    if confirmed:
        posts = booking.message_set.order_by("pk")
        replied = posts.filter(from_mentor=True).exists()
        if request.method == "POST":
            return room_action(request, application, booking, replied)
        context.update(posts=posts, replied=replied)
        if request.mentor and booking.revision:
            context["noted"] = set(
                Note.objects.filter(application=application).values_list(
                    "student_id", flat=True
                )
            )
    elif request.method == "POST":
        if request.POST.get("action") != "propose":
            return HttpResponseBadRequest("Sačekaj potvrdu termina.")
        if booking:
            return redirect("mentoring", pk=pk)
        return propose_time(request, application, request.POST.get("slot", ""))
    elif not booking:
        context["slots"] = available_slots(coach)
        context["retry"] = bookings.exists()
    return render(request, "mentoring.html", context)


urlpatterns = [
    path("mentor/", mentor, name="mentor"),
    path("mentoring/<int:pk>/", mentoring, name="mentoring"),
]
