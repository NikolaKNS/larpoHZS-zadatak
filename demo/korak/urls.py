from django.urls import include, path

from . import actors, discovery, views

urlpatterns = [
    path("challenge/", views.challenge, name="challenge"),
    path("switch/", actors.switch, name="switch"),
    path("", include("korak.mentoring")),
    path("", include("korak.student")),
    path("", include("korak.company")),
    path("", include("korak.ideas")),
    path("", discovery.feed, name="feed"),
    path("saved/", discovery.feed, {"saved": True}, name="saved"),
    path("save/<int:pk>/", discovery.bookmark, name="bookmark"),
    path("profile/", discovery.profile, name="profile"),
    path("studio/", views.studio, name="studio"),
    path("room/<int:pk>/", views.room, name="room"),
]
