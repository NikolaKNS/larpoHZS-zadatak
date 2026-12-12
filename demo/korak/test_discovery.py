from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.core.management import call_command
from django.db import connections
from django.test import Client, TestCase, TransactionTestCase
from django.utils import timezone

from .models import (
    Application,
    Company,
    Competition,
    Mentor,
    Note,
    Offer,
    Project,
    Proposal,
    Slot,
    Student,
)


class DiscoveryTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        # An existing rehearsal must be upgradeable without resetting its mentors.
        cls.una = Mentor.objects.create(name="Una", specialty="Dizajn")
        call_command("seed_demo")
        cls.student = Student.objects.first()
        cls.workshop = Offer.objects.get(kind="workshop")

    def test_seed_is_repeatable(self):
        call_command("seed_demo")
        self.assertEqual(Offer.objects.count(), 3)
        self.assertEqual(Slot.objects.count(), 4)
        self.assertEqual(self.workshop.mentor, self.una)
        self.assertEqual(self.workshop.mentor.specialty, "Dizajn")
        feed = self.client.get("/")
        self.assertContains(feed, "Rezerviši mesto")
        self.assertContains(feed, "Odgovori i prijavi se", count=2)

    def test_software_catalog_and_nordeus_inboxes(self):
        host = Company.objects.get(name="Nordeus")
        contest = Competition.objects.get(company=host)
        self.assertEqual(self.workshop.company, host)
        self.assertEqual(self.workshop.mentor.company, host)
        self.assertEqual(contest.topic, "Mobilne igre")
        self.assertTrue(
            Competition.objects.exclude(company=host).filter(topic="").exists()
        )
        self.assertEqual(
            set(Offer.objects.values_list("topic", flat=True)),
            {"Razvoj igara", "Veb razvoj", "Testiranje softvera"},
        )
        for url in (
            "/",
            "/ideas/",
            f"/apply/{self.workshop.pk}/",
            f"/ideas/competitions/{contest.pk}/",
        ):
            self.assertContains(self.client.get(url), "HZS 9 · Demo")
        self.client.post(
            f"/apply/{self.workshop.pk}/",
            {"actor": self.student.pk, "action": "submit", "answer": "Ponudi savet."},
        )
        self.client.post(
            f"/ideas/competitions/{contest.pk}/enter/",
            {
                "actor": self.student.pk,
                "title": "Prvi potez",
                "body": "Igrač bira boju.",
                "idea_question": "Kako da testiram?",
            },
        )
        self.client.post("/switch/", {"actor": f"company:{host.pk}"})
        self.assertContains(self.client.get("/company/"), "Pregledaj →")
        self.assertContains(
            self.client.get(f"/ideas/competitions/{contest.pk}/"), "Prvi potez"
        )

    def test_seed_updates_existing_host_without_losing_bookings_or_entries(self):
        host = self.workshop.company
        host.name = "Studio Krug"
        host.save()
        old = Competition.objects.get(company=host)
        old.title = "Ideja bez granica"
        old.topic = ""
        old.save()
        project = Project.objects.create(
            student=self.student,
            title="Prethodni rad",
            body="Skica",
            idea_question="Šta dalje?",
        )
        entry = Application.objects.create(
            student=self.student, idea_company=host, project=project, competition=old
        )
        accepted = Application.objects.create(
            student=self.student, offer=self.workshop, status="accepted"
        )
        booking = Proposal.objects.create(
            application=accepted,
            slot=self.una.slot_set.first(),
            status="confirmed",
            team="Mina",
            draft={"answer": "Skica"},
        )
        call_command("seed_demo")
        call_command("seed_demo")
        booking.refresh_from_db()
        self.assertEqual(booking.application.offer.company.name, "Nordeus")
        self.assertEqual(booking.slot.mentor.company, booking.application.offer.company)
        entry.refresh_from_db()
        self.assertEqual(entry.competition.title, "Ideja bez granica")
        self.assertEqual(entry.competition.topic, "")
        self.assertEqual(
            Competition.objects.filter(company=host, title="Prvi minut igre").count(), 1
        )

    def test_bookmark_never_applies_and_survives_expiration(self):
        url = f"/save/{self.workshop.pk}/"
        data = {"actor": self.student.pk, "save": "yes"}
        for _ in range(2):
            self.client.post(url, data)
        self.assertEqual(self.student.saved.count(), 1)
        self.assertFalse(Application.objects.exists())
        Offer.objects.filter(pk=self.workshop.pk).update(deadline=timezone.now())
        self.assertNotContains(self.client.get("/"), self.workshop.title)
        self.assertContains(self.client.get("/saved/"), "Prijave su zatvorene")
        self.client.post(url, dict(data, save="no"))
        self.assertFalse(self.student.saved.exists())

    def test_private_profile_and_role_switch(self):
        data = {"actor": self.student.pk, "title": "Mapa škole", "body": "Tri skice."}
        self.assertRedirects(self.client.post("/profile/", data), "/profile/")
        self.assertContains(self.client.get("/profile/"), data["body"])
        self.assertRedirects(
            self.client.post(
                "/switch/", {"actor": f"student:{Student.objects.last().pk}"}
            ),
            "/",
        )
        self.assertNotContains(self.client.get("/profile/"), data["body"])
        self.assertEqual(self.client.post("/profile/", data).status_code, 404)
        self.assertEqual(Project.objects.count(), 1)
        self.assertRedirects(
            self.client.post(
                "/switch/", {"actor": f"company:{self.workshop.company_id}"}
            ),
            "/company/",
        )
        self.assertEqual(self.client.get("/profile/").status_code, 404)
        self.assertNotContains(self.client.get("/"), "Rezerviši mesto")

    def test_declined_answer_stays_private_and_notes_do_not_leak(self):
        self.client.post(
            f"/apply/{self.workshop.pk}/",
            {
                "actor": self.student.pk,
                "action": "submit",
                "answer": "Moja dva dugmeta",
            },
        )
        entry = Application.objects.get()
        entry.status = "declined"
        entry.save()
        Note.objects.create(
            student=self.student, application=entry, body="Privatni tekst"
        )
        page = self.client.get("/profile/")
        self.assertContains(page, entry.answer)
        self.assertNotContains(page, "Privatni tekst")


class SeatRaceTests(TransactionTestCase):
    def test_only_one_student_gets_final_seat(self):
        call_command("seed_demo")
        event = Offer.objects.get(kind="event")
        event.capacity = 1
        event.save()
        start = Barrier(2)

        def register(student):
            try:
                client = Client()
                client.post("/switch/", {"actor": f"student:{student.pk}"})
                start.wait(timeout=5)
                result = client.post(
                    f"/apply/{event.pk}/", {"actor": student.pk, "action": "submit"}
                )
                return result.status_code
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as workers:
            outcomes = list(workers.map(register, Student.objects.order_by("pk")[:2]))
        self.assertCountEqual(outcomes, [302, 200])
        self.assertEqual(event.applications.get().status, "registered")
        self.assertEqual(event.remaining, 0)
