from datetime import timedelta

from django.core.management import call_command
from django.test import Client, TestCase
from django.utils import timezone

from .mentoring import remaining_reviews
from .models import Application, Competition, Offer, Project, Student


def actor(role, who):
    browser = Client()
    browser.post("/switch/", {"actor": f"{role}:{who.pk}"})
    return browser


class IdeaTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")
        cls.mina, cls.vuk = Student.objects.order_by("pk")[:2]
        cls.offer = Offer.objects.get(kind="workshop")
        cls.host = cls.offer.company
        cls.una = cls.offer.mentor
        cls.luka = Offer.objects.get(kind="internship").mentor
        cls.contest = Competition.objects.get(company=cls.host)
        cls.url = f"/ideas/competitions/{cls.contest.pk}/"
        cls.pitch = {
            "actor": cls.mina.pk,
            "title": "Interaktivna mapa",
            "body": "Pokaži samo izmenjene učionice.",
            "idea_question": "Kako da testiram skicu?",
        }

    def setUp(self):
        self.company = actor("company", self.host)
        self.other = actor("company", self.luka.company)
        self.peer = actor("student", self.vuk)

    def test_private_pitch_and_scoped_requests(self):
        self.assertContains(self.client.get("/"), "Ideje")
        self.assertContains(self.client.get("/ideas/new/"), "Naziv ideje")
        self.assertRedirects(self.client.post("/ideas/new/", self.pitch), "/ideas/")
        project = Project.objects.get()
        self.assertContains(self.client.get("/profile/"), self.pitch["title"])
        self.assertNotContains(self.peer.get("/ideas/"), self.pitch["body"])
        self.assertNotContains(self.company.get("/ideas/"), self.pitch["body"])
        send = f"/ideas/{project.pk}/send/"
        data = {"actor": self.mina.pk, "company": self.host.pk}
        self.assertEqual(
            self.peer.post(send, dict(data, actor=self.vuk.pk)).status_code, 404
        )
        for _ in range(2):
            self.client.post(send, data)
        entry = Application.objects.get()
        self.assertNotContains(self.client.get("/applications/"), self.pitch["body"])
        self.assertContains(self.company.get("/ideas/"), self.pitch["body"])
        self.assertNotContains(self.other.get("/ideas/"), self.pitch["body"])
        url = f"/ideas/review/{entry.pk}/"
        feedback = {"actor": self.host.pk, "feedback": "Probaj sa prvacima."}
        self.assertEqual(
            self.other.post(
                url, dict(feedback, actor=self.luka.company_id)
            ).status_code,
            404,
        )
        self.assertEqual(
            self.company.post(url, dict(feedback, mentor=self.luka.pk)).status_code, 404
        )
        self.assertEqual(
            self.company.get(f"/company/review/{entry.pk}/").status_code, 404
        )
        self.assertRedirects(self.company.post(url, feedback), "/ideas/")
        self.assertContains(self.client.get("/ideas/"), feedback["feedback"])
        self.assertEqual(remaining_reviews(self.una), 2)
        self.client.post(send, dict(data, company=self.luka.company_id))
        self.assertEqual(project.shared_with.count(), 2)
        self.assertNotContains(self.other.get("/ideas/"), feedback["feedback"])

    def test_assignment_booking_and_private_revision(self):
        self.client.post("/ideas/new/", dict(self.pitch, company=self.host.pk))
        entry = Application.objects.get()
        url = f"/ideas/review/{entry.pk}/"
        data = {
            "actor": self.host.pk,
            "mentor": self.una.pk,
            "feedback": "Proveri oznake.",
        }
        self.company.post(url, data)
        self.company.post(url, data)
        self.assertEqual(remaining_reviews(self.una), 1)
        room = f"/mentoring/{entry.pk}/"
        self.assertContains(self.client.get("/ideas/"), room)
        self.assertEqual(self.peer.get(room).status_code, 404)
        self.client.post(
            room,
            {
                "actor": self.mina.pk,
                "action": "propose",
                "slot": self.una.slot_set.first().pk,
            },
        )
        mentor = actor("mentor", self.una)
        self.assertContains(mentor.get("/mentor/"), self.pitch["title"])
        who = f"mentor:{self.una.pk}"
        self.assertRedirects(
            mentor.post(
                "/mentor/",
                {
                    "actor": who,
                    "proposal": entry.proposals.get().pk,
                    "action": "accept",
                },
            ),
            room,
        )
        self.assertContains(mentor.get(room), self.pitch["idea_question"])
        mentor.post(
            room, {"actor": who, "action": "message", "body": "Šta je izmenjeno?"}
        )
        revision = "Nove oznake na mapi"
        self.client.post(
            room,
            {
                "actor": self.mina.pk,
                "action": "revise",
                "answer": revision,
                "reason": "Jasnije je.",
            },
        )
        self.assertContains(self.client.get("/profile/"), revision)
        self.assertNotContains(self.company.get("/ideas/"), revision)
        self.assertEqual(Project.objects.get().body, self.pitch["body"])

    def test_existing_reservation_limits_mentoring_but_allows_feedback(self):
        self.una.capacity = 1
        self.una.save()
        Application.objects.create(
            student=self.vuk, offer=self.offer, status="accepted"
        )
        self.client.post("/ideas/new/", dict(self.pitch, company=self.host.pk))
        entry = Application.objects.ideas().get()
        url = f"/ideas/review/{entry.pk}/"
        data = {"actor": self.host.pk, "feedback": "Pokušaj na papiru."}
        self.company.post(url, dict(data, mentor=self.una.pk))
        entry.refresh_from_db()
        self.assertEqual(entry.status, "submitted")
        self.company.post(url, data)
        entry.refresh_from_db()
        self.assertEqual(entry.status, "feedback")

    def test_publish_any_or_specific_topic(self):
        call_command("seed_demo")
        self.assertEqual(Competition.objects.count(), 2)
        url = "/ideas/competitions/new/"
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertContains(self.company.get(url), "Novo takmičenje")
        for topic in ("", "Čist vazduh"):
            data = {
                "actor": self.host.pk,
                "title": "Poziv",
                "topic": topic,
                "criteria": "Korist za okolinu",
                "reward": "Knjiga",
                "deadline": (timezone.localtime() + timedelta(days=1)).strftime(
                    "%Y-%m-%dT%H:%M"
                ),
            }
            self.assertEqual(self.company.post(url, data).status_code, 302)
            contest = Competition.objects.get(title="Poziv", topic=topic)
            self.assertContains(
                self.client.get(f"/ideas/competitions/{contest.pk}/"),
                topic or "Slobodna tema",
            )
            self.assertContains(self.client.get("/ideas/"), "Poziv")

    def test_existing_pitch_deadline_competition_and_winner_isolation(self):
        self.client.post("/ideas/new/", self.pitch)
        project = Project.objects.get()
        data = {"actor": self.mina.pk, "project": project.pk}
        self.assertEqual(
            self.peer.post(self.url, dict(data, actor=self.vuk.pk)).status_code, 404
        )
        self.assertEqual(self.other.get(self.url).status_code, 404)
        self.client.post(self.url, data)
        self.client.post(self.url, data)
        entry = self.contest.entries.get()
        self.assertContains(self.company.get(self.url), self.pitch["body"])
        self.assertNotContains(self.peer.get(self.url), self.pitch["body"])
        self.peer.post(
            self.url + "enter/",
            dict(self.pitch, actor=self.vuk.pk, title="Drugi predlog"),
        )
        second = self.contest.entries.get(student=self.vuk)
        winner = {"actor": self.host.pk, "action": "winner", "entry": entry.pk}
        self.company.post(self.url, winner)
        self.contest.refresh_from_db()
        self.assertIsNone(self.contest.winner_id)
        self.company.post(self.url, dict(winner, action="close"))
        self.assertRedirects(self.company.post(self.url, winner), self.url)
        self.company.post(self.url, dict(winner, entry=second.pk))
        self.contest.refresh_from_db()
        self.assertEqual(self.contest.winner_id, entry.pk)
        self.assertContains(self.client.get("/ideas/"), "Tvoja ideja je pobedila")
        self.assertContains(self.client.get("/profile/"), "Pobednička ideja")
        self.assertContains(self.peer.get("/ideas/"), "izabrana druga ideja")
        self.assertNotContains(self.peer.get("/ideas/"), project.title)

    def test_late_entries_preserve_work_without_sharing(self):
        self.contest.deadline = timezone.now()
        self.contest.save()
        self.client.post(self.url + "enter/", self.pitch)
        self.assertEqual(Project.objects.count(), 1)
        self.assertFalse(self.contest.entries.exists())
        self.assertNotContains(self.client.get("/ideas/"), self.contest.title)
