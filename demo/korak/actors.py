"""Fictional roles for the loopback demo. Never use for authentication."""

from django.http import Http404
from django.shortcuts import redirect
from django.views.decorators.http import require_POST

from .models import Company, Mentor, Student

ACTORS = {"student": Student, "company": Company, "mentor": Mentor}


def resolve(value):
    role, _, pk = value.partition(":")
    if role in ACTORS and pk.isdecimal() and len(pk) < 19:
        actor = ACTORS[role].objects.filter(pk=pk).first()
        if actor:
            return role, actor
    raise Http404


def actor_middleware(get_response):
    def middleware(request):
        request.student = request.mentor = request.company = None
        value = request.session.get("actor")
        if value:
            role, actor = resolve(value)
            setattr(request, role, actor)
        else:
            request.student = Student.objects.first()
        response = get_response(request)
        response["Cache-Control"] = "private, no-store"
        return response

    return middleware


def context(request):
    return {
        "student": request.student,
        "company": request.company,
        "mentor": request.mentor,
        "actor": request.student or request.company or request.mentor,
        "nav": request.resolver_match.url_name,
        "students": Student.objects.all(),
        "companies": Company.objects.all(),
        "coaches": Mentor.objects.all(),
    }


@require_POST
def switch(request):
    value = request.POST.get("actor", "")
    role, _ = resolve(value)
    request.session.flush()
    request.session["actor"] = value
    return redirect("feed" if role == "student" else role)
