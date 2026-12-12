from django.contrib import messages
from django.db.models import Prefetch
from django.http import Http404, HttpResponse, HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.http import require_http_methods, require_POST

from . import views
from .models import Application, Note, Offer, Project, Proposal


@require_http_methods(["GET", "POST"])
def feed(request, saved=False):
    if request.method == "POST":
        # Keep the original rehearsal role form working for older clients.
        return views.challenge(request)
    student = request.student
    if saved and not student:
        raise Http404
    offers = Offer.objects.select_related("company", "mentor").order_by(
        "deadline", "pk"
    )
    if saved:
        offers = offers.filter(student=student)
    else:
        offers = offers.filter(deadline__gt=timezone.now())
    entries = {}
    bookmarks = set()
    if student:
        entries = {
            e.offer_id: e
            for e in Application.objects.opportunities().for_student(student)
        }
        bookmarks = set(student.saved.values_list("pk", flat=True))
    for offer in offers:
        offer.entry = entries.get(offer.pk)
        offer.bookmarked = offer.pk in bookmarks
        offer.left = offer.remaining
    return render(
        request,
        "feed.html",
        {
            "offers": offers,
            "saved_page": saved,
            "locations": sorted({o.location for o in offers}),
            "topics": sorted({o.topic for o in offers}),
        },
    )


def current_student(request):
    if not request.student or (
        request.method == "POST"
        and request.POST.get("actor") != str(request.student.pk)
    ):
        raise Http404
    return request.student


@require_POST
def bookmark(request, pk):
    student = current_student(request)
    offer = get_object_or_404(Offer, pk=pk)
    if request.POST.get("save") == "yes":
        student.saved.add(offer)
    else:
        student.saved.remove(offer)
    if request.headers.get("Accept") == "application/json":
        return HttpResponse(status=204)
    return redirect("saved" if request.POST.get("saved_page") else "feed")


@require_http_methods(["GET", "POST"])
def profile(request):
    student = current_student(request)
    if request.method == "POST":
        data = request.POST
        if data.get("action") == "interests":
            student.interests = data.get("interests", "").strip()[:140]
            student.save(update_fields=["interests"])
        else:
            title = data.get("title", "").strip()
            body = data.get("body", "").strip()
            if not 0 < len(title) <= 100 or not 0 < len(body) <= 2000:
                return HttpResponseBadRequest("Unesi naslov i opis projekta.")
            Project.objects.create(
                student=student,
                title=title,
                body=body,
                contribution=data.get("contribution", "").strip()[:200],
            )
            messages.success(request, "Projekat je dodat u portfolio.")
        return redirect("profile")
    return render(
        request,
        "profile.html",
        {
            "projects": Project.objects.filter(student=student)
            .select_related("application__offer__company")
            .prefetch_related(
                Prefetch(
                    "shared_with",
                    queryset=Application.objects.ideas()
                    .filter(student=student)
                    .select_related("idea_mentor", "competition")
                    .prefetch_related(
                        Prefetch(
                            "proposals",
                            queryset=Proposal.objects.filter(
                                status="confirmed", revision__isnull=False
                            ),
                            to_attr="revisions",
                        )
                    ),
                    to_attr="idea_requests",
                )
            )
            .order_by("-pk"),
            "notes": Note.objects.filter(student=student)
            .defer("body")
            .select_related("application__offer__mentor"),
        },
    )
