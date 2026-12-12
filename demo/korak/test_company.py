from datetime import timedelta

from django.core.management import call_command
from django.test import Client, TestCase
from django.utils import timezone

from .models import Application, Mentor, Note, Offer, Project, Student


class CompanyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")
        cls.workshop = Offer.objects.get(kind="workshop")
        cls.internship = Offer.objects.get(kind="internship")
        cls.student, cls.partner = Student.objects.order_by("pk")[:2]
        cls.company = cls.workshop.company

    def setUp(self):
        session = self.client.session
        session["actor"] = f"company:{self.company.pk}"
        session.save()

    def post(self, entry, action, **kwargs):
        return self.client.post(
            f"/company/review/{entry.pk}/",
            {"actor": self.company.pk, "action": action, **kwargs},
        )

    def test_publish_and_validate(self):
        url = "/company/new/"
        fields = {
            "actor": self.company.pk,
            "mode": "selective",
            "art": "studio",
            "title": "Test",
            "topic": "Dizajn",
            "kind": "workshop",
            "location": "Beograd",
            "schedule": "Subota",
            "capacity": 1,
            "benefit": "Razgovor",
            "eligibility": "Svi",
            "description": "Radionica",
            "deadline": (timezone.localtime() + timedelta(days=1)).strftime(
                "%Y-%m-%dT%H:%M"
            ),
            "question": "Šta?",
            "criteria": "Obrazloženje",
            "decision": "Petak",
            "mentor": self.workshop.mentor_id,
        }
        self.assertContains(self.client.get(url), "Objavi priliku")
        for invalid in (
            {"question": ""},
            {"deadline": "2020-01-01T00:00"},
            {"capacity": 0},
            {"capacity": 3},
            {"mentor": self.internship.mentor_id},
        ):
            response = self.client.post(url, {**fields, **invalid})
            self.assertTrue(response.context["form"].errors)
            self.assertFalse(Offer.objects.filter(title="Test").exists())
        self.assertRedirects(self.client.post(url, fields), "/company/")
        offer = Offer.objects.get(title="Test")
        self.assertEqual(offer.company, self.company)
        self.assertTrue(offer.selective)
        self.assertRedirects(
            self.client.post(url, dict(fields, title="Open", mode="open")), "/company/"
        )
        event = Offer.objects.get(title="Open")
        self.assertFalse(event.selective)
        self.assertIsNone(event.mentor_id)

    def test_review_scopes_partner_consent_and_hides_notes_after_decision(self):
        prior = Application.objects.create(
            student=self.student,
            partner=self.partner,
            offer=self.internship,
            status="accepted",
        )
        Note.objects.create(
            student=self.student, application=prior, body="Prva beleška"
        )
        Note.objects.create(
            student=self.partner, application=prior, body="Druga beleška"
        )
        project = Project.objects.create(
            student=self.student, title="Portfolio", body="Skica profila"
        )
        entry = Application.objects.create(
            student=self.student,
            partner=self.partner,
            offer=self.workshop,
            answer="Naše rešenje",
            share_notes=True,
            project=project,
        )
        url = f"/company/review/{entry.pk}/"
        self.assertEqual(Client().get(url).status_code, 404)
        self.assertEqual(self.post(prior, "deliver").status_code, 404)
        self.assertEqual(
            self.post(entry, "review", actor=self.internship.company_id).status_code,
            404,
        )
        self.assertEqual(self.post(entry, "accept").status_code, 400)
        first = self.client.get(url)
        self.assertContains(first, entry.answer)
        self.assertNotContains(first, project.body)
        self.assertNotContains(first, "Prva beleška")
        self.post(entry, "review")
        with self.assertLogs("django.korak.company", level="INFO"):
            reviewed = self.client.get(url)
        self.assertContains(reviewed, project.body)
        self.assertContains(reviewed, "Prva beleška")
        self.assertNotContains(reviewed, "Druga beleška")
        Application.objects.filter(pk=entry.pk).update(
            share_notes=False, partner_notes=True
        )
        changed = self.client.get(url)
        self.assertNotContains(changed, "Prva beleška")
        self.assertContains(changed, "Druga beleška")
        self.post(entry, "decline")
        entry.refresh_from_db()
        self.assertEqual(entry.status, "submitted")
        self.post(entry, "decline", feedback="Dodajte test.")
        self.post(entry, "accept")
        entry.refresh_from_db()
        self.assertEqual(entry.status, "declined")
        self.assertEqual(entry.feedback, "Dodajte test.")
        final = self.client.get(url)
        self.assertNotContains(final, "Druga beleška")
        self.assertNotContains(final, project.body)

    def test_acceptance_checks_both_limits_and_delivery(self):
        first, second = [
            Application.objects.create(
                offer=self.workshop, student=student, reviewed=True
            )
            for student in (self.student, self.partner)
        ]
        Offer.objects.filter(pk=self.workshop.pk).update(capacity=1)
        self.post(first, "accept")
        self.post(first, "deliver")
        first.refresh_from_db()
        self.assertEqual(first.status, "accepted")
        self.assertTrue(first.delivered)
        self.post(second, "accept")
        second.refresh_from_db()
        self.assertEqual(second.status, "submitted")
        Offer.objects.filter(pk=self.workshop.pk).update(capacity=2)
        Mentor.objects.filter(pk=self.workshop.mentor_id).update(capacity=1)
        self.post(second, "accept")
        second.refresh_from_db()
        self.assertEqual(second.status, "submitted")
        self.assertEqual(self.workshop.remaining, 1)

    def test_unconfirmed_or_withdrawn_entries_do_not_reach_inbox(self):
        entry = Application.objects.create(
            student=self.student,
            partner=self.partner,
            offer=self.workshop,
            answer="Nedovršena prijava",
            status="invited",
        )
        url = f"/company/review/{entry.pk}/"
        for status in ("invited", "withdrawn"):
            entry.status = status
            entry.save()
            self.assertNotContains(self.client.get("/company/"), url)
            self.assertEqual(self.client.get(url).status_code, 404)
            self.assertEqual(self.post(entry, "review").status_code, 404)
