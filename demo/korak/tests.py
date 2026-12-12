from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.core.management import call_command
from django.db import connections
from django.test import Client, TestCase, TransactionTestCase

from .models import Proposal, Slot
from .views import TEAMS, propose

DRAFT = {
    "choice": "A",
    "first": "Treniraj",
    "second": "Revanš",
    "reason": "Zbog brzine",
    "question": "Kako da testiramo?",
}
EDIT = {
    "first": "Treniraj",
    "second": "Novi meč",
    "reason": "Početnik će lakše pronaći novi meč.",
}


class InteractionTests(TestCase):
    def setUp(self):
        call_command("seed_demo")
        self.slot = Slot.objects.first()
        self.mentor = Client()
        self.mentor.post("/", {"role": "Una"})
        self.client.post("/", dict(DRAFT, role="Iskra"))
        self.client.post("/studio/", {"slot": self.slot.pk})
        self.item = Proposal.objects.get()
        self.decision = {"proposal": self.item.pk, "action": "yes"}
        self.url = f"/room/{self.item.pk}/"

    def test_human_reply_then_revision(self):
        self.assertNotContains(self.mentor.get("/studio/"), DRAFT["question"])
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertRedirects(self.mentor.post("/studio/", self.decision), self.url)
        self.assertContains(self.mentor.get(self.url), DRAFT["question"])
        self.assertEqual(self.client.post(self.url, EDIT).status_code, 400)
        self.client.post(self.url, {"body": "Pitanje tima"})
        self.assertEqual(self.client.post(self.url, EDIT).status_code, 400)
        self.mentor.post(self.url, {"body": "Zašto?"})
        self.assertEqual(self.mentor.post(self.url, EDIT).status_code, 400)
        self.assertEqual(self.client.post(self.url, DRAFT).status_code, 400)
        self.client.post(self.url, EDIT)
        self.client.post(self.url, dict(EDIT, second="Drugi pokušaj"))
        self.item.refresh_from_db()
        self.assertEqual(self.item.draft, DRAFT)
        self.assertEqual(self.item.revision, EDIT)
        self.assertContains(self.mentor.get(self.url), EDIT["reason"])

    def test_unrelated_role_and_duplicate_request(self):
        other = Client()
        other.post("/", {"role": "Luka"})
        self.assertEqual(other.post("/studio/", self.decision).status_code, 404)
        self.client.post("/studio/", {"slot": self.slot.pk})
        self.assertEqual(Proposal.objects.count(), 1)
        self.mentor.post("/studio/", self.decision)
        for viewer in (other, Client()):
            self.assertEqual(viewer.get(self.url).status_code, 404)
            self.assertEqual(viewer.post(self.url, {"body": "x"}).status_code, 404)

    def test_decline_frees_team(self):
        self.mentor.post("/studio/", dict(self.decision, action="no"))
        self.client.post("/studio/", {"slot": self.slot.pk})
        self.assertEqual(Proposal.objects.filter(status="pending").count(), 1)
        self.assertEqual(self.mentor.get(self.url).status_code, 404)

    def test_cap_applies_to_different_times(self):
        mentor = self.slot.mentor
        mentor.capacity = 1
        mentor.save()
        other = Proposal.objects.create(
            team="Sova", slot=mentor.slot_set.last(), draft=DRAFT
        )
        self.item.decide(True)
        self.assertEqual(other.decide(True), "stale")
        self.assertEqual(Proposal.objects.filter(status="confirmed").count(), 1)


class RaceTests(TransactionTestCase):
    def test_fifth_team_keeps_draft_no_fake_booking(self):
        call_command("seed_demo")
        slots = list(Slot.objects.all())
        for team, slot in zip(TEAMS[:3], slots):
            Proposal.objects.create(team=team, slot=slot, draft=DRAFT).decide(True)
        for team in TEAMS[3:]:
            self.assertTrue(propose(team, slots[-1].pk, DRAFT))
        start = Barrier(2)

        def accept(request):
            try:
                start.wait(timeout=5)
                return request.decide(True)
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as workers:
            outcomes = list(
                workers.map(accept, list(Proposal.objects.filter(status="pending")))
            )
        self.assertCountEqual(outcomes, ["confirmed", "stale"])
        self.assertEqual(Proposal.objects.filter(status="confirmed").count(), 4)
        loser = Proposal.objects.get(status="unavailable")
        self.assertEqual(loser.draft, DRAFT)
        self.client.post("/", dict(DRAFT, role=loser.team))
        self.assertContains(self.client.get("/studio/"), "Nema slobodnih mesta")
