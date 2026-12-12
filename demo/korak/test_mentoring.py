from django.core.management import call_command
from django.test import Client, TestCase
from django.urls import reverse

from .mentoring import remaining_reviews
from .models import Application, Note, Offer, Proposal, Student
from .views import propose


def as_actor(role, obj):
    client = Client()
    session = client.session
    session["actor"] = f"{role}:{obj.pk}"
    session.save()
    return client


class MentoringTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")
        cls.offer = Offer.objects.get(kind="workshop")
        cls.other = Offer.objects.get(kind="internship")
        cls.coach = cls.offer.mentor
        cls.mina, cls.vuk, cls.sara = list(Student.objects.order_by("pk")[:3])
        cls.entry = cls.offer.applications.create(
            student=cls.mina,
            partner=cls.vuk,
            status="accepted",
            answer="Ponudi revanš i pomoć.",
        )
        for member in cls.entry.members:
            cls.entry.projects.create(
                student=member, body=cls.entry.answer, title=cls.offer.title
            )
        cls.slot = cls.coach.slot_set.first()
        cls.url = reverse("mentoring", args=[cls.entry.pk])
        cls.inbox = reverse("mentor")

    def setUp(self):
        self.mentor = as_actor("mentor", self.coach)
        self.partner = as_actor("student", self.vuk)
        self.booking = {
            "actor": self.mina.pk,
            "action": "propose",
            "slot": self.slot.pk,
        }

    def request_review(self):
        self.client.post(self.url, self.booking)
        self.item = self.entry.proposals.get()
        self.accept = {
            "actor": f"mentor:{self.coach.pk}",
            "action": "accept",
            "proposal": self.item.pk,
        }

    def test_pair_books_then_revises_both_projects_after_reply(self):
        self.assertContains(self.client.get(self.url), "Predloži termin")
        self.request_review()
        self.assertContains(self.partner.get(self.url), "Čeka se potvrda")
        self.assertNotContains(self.mentor.get(self.inbox), self.entry.answer)
        self.assertEqual(self.mentor.get(self.url).status_code, 404)
        self.assertRedirects(self.mentor.post(self.inbox, self.accept), self.url)
        self.assertContains(self.mentor.get(self.url), self.entry.answer)
        revision = {
            "actor": self.vuk.pk,
            "action": "revise",
            "answer": "Ponudi revanš i prikaz greške.",
            "reason": "Jasnije je za početnika.",
        }
        self.assertEqual(self.partner.post(self.url, revision).status_code, 400)
        note = {
            "actor": self.accept["actor"],
            "action": "note",
            "member": self.vuk.pk,
            "body": "Proverio je nazive na dva primera.",
        }
        self.assertEqual(self.mentor.post(self.url, note).status_code, 400)
        self.mentor.post(
            self.url,
            {"actor": self.accept["actor"], "action": "message", "body": "Koji savet?"},
        )
        self.assertContains(self.partner.get(self.url), "Koji savet?")
        self.assertRedirects(self.partner.post(self.url, revision), self.url)
        self.assertEqual(
            self.entry.projects.filter(
                body=self.entry.answer, revision=revision["answer"]
            ).count(),
            2,
        )
        self.assertEqual(
            self.mentor.post(self.url, dict(note, member=self.sara.pk)).status_code, 404
        )
        self.mentor.post(self.url, note)
        self.mentor.post(self.url, note)
        self.assertEqual(Note.objects.get().student, self.vuk)
        self.assertNotContains(self.partner.get(self.url), note["body"])

    def test_accepted_members_and_assigned_mentor_only(self):
        wrong = as_actor("mentor", self.other.mentor)
        self.client.post(
            self.url, dict(self.booking, slot=self.other.mentor.slot_set.first().pk)
        )
        self.assertFalse(Proposal.objects.exists())
        self.assertEqual(self.partner.post(self.url, self.booking).status_code, 404)
        self.request_review()
        self.client.post(self.url, self.booking)
        self.assertEqual(Proposal.objects.count(), 1)
        self.assertEqual(
            wrong.post(
                self.inbox, dict(self.accept, actor=f"mentor:{self.other.mentor_id}")
            ).status_code,
            404,
        )
        self.mentor.post(self.inbox, self.accept)
        for viewer in (
            wrong,
            as_actor("student", self.sara),
            as_actor("company", self.offer.company),
        ):
            self.assertEqual(viewer.get(self.url).status_code, 404)
        legacy = Client()
        legacy.post("/challenge/", {"role": self.coach.name})
        self.assertEqual(legacy.get(f"/room/{self.item.pk}/").status_code, 404)
        self.entry.status = "withdrawn"
        self.entry.save()
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_slot_conflict_keeps_place_and_allows_another_time(self):
        self.request_review()
        other = self.offer.applications.create(
            student=self.sara, status="accepted", answer="Druga ideja"
        )
        self.assertEqual(remaining_reviews(self.coach), 0)
        self.assertFalse(propose("Iskra", self.slot.pk, {}))
        url = reverse("mentoring", args=[other.pk])
        sara = as_actor("student", self.sara)
        sara.post(url, dict(self.booking, actor=self.sara.pk))
        self.mentor.post(self.inbox, self.accept)
        self.assertEqual(remaining_reviews(self.coach), 0)
        self.assertEqual(other.proposals.get().status, "unavailable")
        self.assertContains(sara.get(url), "Mesto na programu je i dalje tvoje.")
        sara.post(
            url,
            dict(self.booking, actor=self.sara.pk, slot=self.coach.slot_set.last().pk),
        )
        self.assertEqual(
            other.proposals.get(status="pending").draft["answer"], other.answer
        )

    def test_multiple_opportunities_have_independent_bookings(self):
        self.request_review()
        second = Application.objects.create(
            student=self.mina,
            offer=self.other,
            status="accepted",
            answer="Sačuvaj rad.",
        )
        self.client.post(
            reverse("mentoring", args=[second.pk]),
            dict(self.booking, slot=self.other.mentor.slot_set.first().pk),
        )
        self.assertEqual(Proposal.objects.filter(status="pending").count(), 2)
        self.mentor.post(self.inbox, dict(self.accept, action="decline"))
        self.assertEqual(self.entry.proposals.get().status, "declined")
        self.assertEqual(second.proposals.get().status, "pending")
