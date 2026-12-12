from django.db import IntegrityError, transaction
from django.http import Http404, HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from .mentoring import remaining_reviews
from .models import Mentor, Message, Proposal, Slot

TEAMS = ("Iskra", "Bura", "Sova", "Puls", "Talas")


def read_fields(request, **limits):
    values = {k: request.POST.get(k, "").strip() for k in limits}
    if all(0 < len(v) <= limits[k] for k, v in values.items()):
        return values


def roles(request):
    return {
        "team": request.session.get("team"),
        "mentor": request.session.get("mentor"),
    }


def fail(request):
    return HttpResponseBadRequest("Proveri unos i pokušaj ponovo.")


@require_http_methods(["GET", "POST"])
def challenge(request):
    if request.method == "POST":
        # Local role selection for a rehearsal. These are not production accounts.
        name = request.POST.get("role")
        if name in TEAMS:
            draft = read_fields(
                request, choice=1, first=32, second=32, reason=240, question=240
            )
            if (
                not draft
                or draft["choice"] not in ("A", "B")
                or draft["first"] == draft["second"]
            ):
                return fail(request)
            request.session.flush()
            request.session.update({"team": name, "draft": draft})
        elif Mentor.objects.filter(name=name).exists():
            request.session.flush()
            request.session["mentor"] = name
        elif name == "exit":
            request.session.flush()
            return redirect("challenge")
        else:
            return fail(request)
        return redirect("studio")
    return render(
        request,
        "challenge.html",
        {
            **roles(request),
            "teams": TEAMS,
            "mentors": Mentor.objects.all(),
        },
    )


@transaction.atomic
def propose(team, slot_id, draft):
    slot = get_object_or_404(Slot, pk=slot_id)
    mentor = Mentor.objects.select_for_update().get(pk=slot.mentor_id)
    confirmed = Proposal.objects.filter(status="confirmed", slot__mentor=mentor)
    if (
        slot.start <= timezone.now()
        or confirmed.filter(slot=slot).exists()
        or not remaining_reviews(mentor)
    ):
        return False
    Proposal.objects.create(team=team, slot=slot, draft=draft)
    return True


@transaction.atomic
def decide_legacy(item, accept):
    if accept:
        mentor = Mentor.objects.select_for_update().get(pk=item.slot.mentor_id)
        if not remaining_reviews(mentor):
            Proposal.objects.filter(pk=item.pk, status="pending").update(
                status="unavailable"
            )
            return "unavailable"
    return item.decide(accept)


@require_http_methods(["GET", "POST"])
def studio(request):
    context = roles(request)
    team, mentor = context["team"], context["mentor"]
    if not team and not mentor:
        return redirect("challenge")
    if request.method == "POST":
        data = request.POST
        if team and data.get("slot", "").isdigit():
            try:
                ok = propose(team, data["slot"], request.session["draft"])
            except IntegrityError:
                ok = False
            if not ok:
                request.session["warning"] = (
                    "Termin više nije dostupan ili već imaš predlog."
                )
        elif (
            mentor
            and data.get("proposal", "").isdigit()
            and data.get("action") in ("yes", "no")
        ):
            item = get_object_or_404(
                Proposal,
                application__isnull=True,
                pk=data["proposal"],
                slot__mentor__name=mentor,
            )
            result = decide_legacy(item, data["action"] == "yes")
            if result == "confirmed":
                return redirect("room", pk=item.pk)
            if result != "declined":
                request.session["warning"] = (
                    "Predlog je istekao ili je mesto popunjeno."
                )
        else:
            return fail(request)
        return redirect("studio")

    context["warning"] = request.session.pop("warning", None)
    requests = (
        Proposal.objects.filter(application__isnull=True)
        .select_related("slot__mentor")
        .order_by("-id")
    )
    if mentor:
        context["requests"] = requests.filter(
            slot__mentor__name=mentor, status__in=["pending", "confirmed"]
        )
    else:
        last = requests.filter(team=team).first()
        if last and last.status == "confirmed":
            return redirect("room", pk=last.pk)
        if last and last.status == "pending" and last.slot.start <= timezone.now():
            Proposal.objects.filter(pk=last.pk, status="pending").update(
                status="unavailable"
            )
            return redirect("studio")
        if last and last.status == "pending":
            context["pending"] = last
        else:
            taken = Proposal.objects.filter(status="confirmed")
            available = [m for m in Mentor.objects.all() if remaining_reviews(m)]
            context["slots"] = (
                Slot.objects.select_related("mentor")
                .filter(start__gt=timezone.now(), mentor__in=available)
                .exclude(pk__in=taken.values("slot_id"))
                .order_by("start")
            )
            if last:
                context["warning"] = (
                    "Prethodni predlog nije prihvaćen. Tvoj nacrt je sačuvan."
                )
        context["draft"] = request.session["draft"]
    return render(request, "studio.html", context)


@require_http_methods(["GET", "POST"])
def room(request, pk):
    context = roles(request)
    rooms = Proposal.objects.filter(
        status="confirmed", application__isnull=True
    ).select_related("slot__mentor")
    if context["team"]:
        rooms = rooms.filter(team=context["team"])
    elif context["mentor"]:
        rooms = rooms.filter(slot__mentor__name=context["mentor"])
    else:
        raise Http404
    item = get_object_or_404(rooms, pk=pk)
    posts = item.message_set.order_by("pk")
    replied = posts.filter(from_mentor=True).exists()
    if request.method == "POST":
        if "body" in request.POST:
            message = read_fields(request, body=600)
            if not message:
                return fail(request)
            Message.objects.create(
                room=item, from_mentor=bool(context["mentor"]), **message
            )
        elif context["team"] and replied:
            revision = read_fields(request, first=32, second=32, reason=240)
            if (
                not revision
                or revision["first"] == revision["second"]
                or all(revision[k] == item.draft[k] for k in ("first", "second"))
            ):
                return fail(request)
            Proposal.objects.filter(pk=pk, revision__isnull=True).update(
                revision=revision
            )
        else:
            return fail(request)
        return redirect("room", pk=pk)
    return render(
        request,
        "room.html",
        {
            **context,
            "item": item,
            "posts": posts,
            "replied": replied,
        },
    )
