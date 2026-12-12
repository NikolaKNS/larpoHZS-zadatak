from django.core.management import call_command
from django.test import Client, TestCase
from django.urls import reverse
from django.utils import timezone

from .models import Application, Note, Offer, Project, Student


class StudentTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")
        cls.mina, cls.vuk, cls.sara = Student.objects.order_by("pk")[:3]
        cls.open = Offer.objects.get(kind="event")
        cls.workshop = Offer.objects.get(kind="workshop")

    def act(self, student, offer=None, **data):
        client = Client()
        session = client.session
        session["actor"] = f"student:{student.pk}"
        session.save()
        url = reverse("applications")
        if offer:
            url = reverse("apply", args=[offer.pk])
            data["action"] = "submit"
        return client.post(url, {"actor": student.pk, **data})

    def test_registration_duplicate_and_last_seat(self):
        self.open.capacity = 2
        self.open.save()
        self.act(self.mina, self.open, partner=self.vuk.pk)
        invitation = self.open.applications.get()
        self.assertEqual(self.open.remaining, 2)
        self.act(self.sara, self.open)
        self.act(self.sara, self.open)
        self.act(self.vuk, action="confirm", entry=invitation.pk)
        invitation.refresh_from_db()
        self.assertEqual(invitation.status, "invited")
        self.assertEqual(self.open.remaining, 1)
        self.act(self.vuk, self.open)
        self.assertEqual(self.open.remaining, 1)
        self.act(
            self.sara,
            action="withdraw",
            entry=self.open.applications.get(student=self.sara).pk,
        )
        self.act(self.vuk, action="confirm", entry=invitation.pk)
        self.assertEqual(self.open.remaining, 0)
        self.assertFalse(Project.objects.exists())

    def test_pair_confirmation_requires_consent_and_saves_per_student(self):
        self.act(
            self.mina,
            self.workshop,
            partner=self.vuk.pk,
            answer="Dva dugmeta",
            contribution="Dizajn",
        )
        entry = self.workshop.applications.get()
        self.act(self.mina, action="confirm", entry=entry.pk)
        self.assertEqual(
            self.act(self.sara, action="confirm", entry=entry.pk).status_code, 404
        )
        self.act(self.vuk, action="confirm", entry=entry.pk)
        self.assertFalse(Project.objects.exists())
        for _ in range(2):
            self.act(
                self.vuk,
                action="confirm",
                entry=entry.pk,
                contribution="Test",
                notes="yes",
            )
        entry.refresh_from_db()
        self.assertEqual(entry.status, "submitted")
        self.assertTrue(entry.partner_notes)
        self.assertFalse(entry.share_notes)
        self.act(self.vuk, action="notes", entry=entry.pk, notes="no")
        entry.refresh_from_db()
        self.assertFalse(entry.partner_notes)
        self.assertCountEqual(
            entry.projects.values_list("student", "contribution"),
            [(self.mina.pk, "Dizajn"), (self.vuk.pk, "Test")],
        )
        internship = Offer.objects.get(kind="internship")
        private = entry.projects.get(student=self.mina)
        self.assertEqual(
            self.act(
                self.mina, internship, project=private.pk, answer="Moj rad"
            ).status_code,
            404,
        )
        self.act(self.mina, action="withdraw", entry=entry.pk)
        self.assertEqual(entry.projects.count(), 2)
        self.assertEqual(self.workshop.applications.get().status, "withdrawn")

    def test_declining_invite_keeps_work_and_allows_solo(self):
        self.act(
            self.mina,
            self.workshop,
            partner=self.vuk.pk,
            answer="Moj nacrt",
            contribution="Ideja",
        )
        entry = self.workshop.applications.get()
        self.act(self.vuk, action="decline", entry=entry.pk)
        self.assertFalse(Application.objects.exists())
        self.assertEqual(Project.objects.get(student=self.mina).body, "Moj nacrt")
        self.act(self.vuk, self.workshop, answer="Novi nacrt")
        self.assertEqual(self.workshop.applications.get().student, self.vuk)

    def test_stale_form_and_private_project(self):
        project = Project.objects.create(
            student=self.vuk, title="Privatno", body="Moj rad"
        )
        self.assertEqual(
            self.act(
                self.mina, self.workshop, project=project.pk, answer="Pokušaj"
            ).status_code,
            404,
        )
        self.assertEqual(
            self.act(
                self.mina, self.workshop, actor=self.vuk.pk, answer="Pokušaj"
            ).status_code,
            404,
        )
        self.assertFalse(Application.objects.exists())

    def test_closed_and_note_privacy(self):
        self.act(self.mina, self.workshop, answer="Moj predlog")
        entry = self.workshop.applications.get()
        Note.objects.create(application=entry, student=self.mina, body="Tajna beleška")
        self.assertNotContains(
            self.client.get(reverse("applications")), "Tajna beleška"
        )
        internship = Offer.objects.get(kind="internship")
        brief = self.client.get(reverse("apply", args=[internship.pk]))
        self.assertContains(brief, internship.title)
        self.assertNotContains(brief, "Tajna beleška")
        internship.deadline = timezone.now()
        internship.save()
        response = self.act(self.mina, internship, answer="Moj pokušaj")
        self.assertContains(response, "Rok za prijavu je prošao")
        self.assertFalse(internship.applications.exists())
