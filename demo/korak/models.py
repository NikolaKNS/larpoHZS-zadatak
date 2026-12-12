from django.db import models, transaction
from django.db.models import Q
from django.utils import timezone


class Mentor(models.Model):
    company = models.ForeignKey("Company", null=True, on_delete=models.PROTECT)
    name = models.CharField(max_length=24, unique=True)
    specialty = models.CharField(max_length=80)
    capacity = models.PositiveSmallIntegerField(default=2)


class Slot(models.Model):
    mentor = models.ForeignKey(Mentor, on_delete=models.CASCADE)
    start = models.DateTimeField()

    class Meta:
        constraints = (
            models.UniqueConstraint(fields=["mentor", "start"], name="one_opening"),
        )


class Proposal(models.Model):
    application = models.ForeignKey(
        "Application", null=True, related_name="proposals", on_delete=models.PROTECT
    )
    # A confirmed proposal is both the reservation and the private team room.
    team = models.CharField(max_length=24)
    slot = models.ForeignKey(Slot, on_delete=models.CASCADE)
    status = models.CharField(max_length=12, default="pending")
    draft = models.JSONField()
    revision = models.JSONField(null=True)

    class Meta:
        constraints = (
            models.UniqueConstraint(
                fields=["team"],
                condition=Q(
                    application__isnull=True, status__in=["pending", "confirmed"]
                ),
                name="one_current_request_per_team",
            ),
            models.UniqueConstraint(
                fields=["application"],
                condition=Q(status__in=["pending", "confirmed"]),
                name="one_current_request_per_application",
            ),
            models.UniqueConstraint(
                fields=["slot"],
                condition=Q(status="confirmed"),
                name="one_team_per_slot",
            ),
        )

    @transaction.atomic
    def decide(self, accept):
        # Same order for every decision, even when two slots compete for capacity.
        mentor = Mentor.objects.select_for_update().get(pk=self.slot.mentor_id)
        current = Proposal.objects.select_for_update().get(pk=self.pk)
        if current.status != "pending":
            return "stale"
        current.status = "declined"
        if accept:
            confirmed = Proposal.objects.filter(slot__mentor=mentor, status="confirmed")
            if (
                current.slot.start <= timezone.now()
                or confirmed.count() >= mentor.capacity
                or confirmed.filter(slot_id=current.slot_id).exists()
            ):
                current.status = "unavailable"
            else:
                current.status = "confirmed"
        current.save(update_fields=["status"])
        if current.status == "confirmed":
            pending = Proposal.objects.filter(slot__mentor=mentor, status="pending")
            if confirmed.count() < mentor.capacity:
                pending = pending.filter(slot=current.slot)
            pending.update(status="unavailable")
        return current.status


class Message(models.Model):
    room = models.ForeignKey(Proposal, on_delete=models.CASCADE)
    from_mentor = models.BooleanField()
    body = models.CharField(max_length=600)


class Student(models.Model):
    name = models.CharField(max_length=40, unique=True)
    interests = models.CharField(max_length=140, blank=True)
    saved = models.ManyToManyField("Offer", blank=True)

    def __str__(self):
        return self.name


class Company(models.Model):
    name = models.CharField(max_length=60, unique=True)

    def __str__(self):
        return self.name


class Offer(models.Model):
    KINDS = (("workshop", "Radionica"), ("event", "Događaj"), ("internship", "Praksa"))
    company = models.ForeignKey(Company, on_delete=models.PROTECT)
    title = models.CharField(max_length=100)
    kind = models.CharField(max_length=16, choices=KINDS)
    topic = models.CharField(max_length=40)
    location = models.CharField(max_length=80)
    schedule = models.CharField(max_length=100)
    deadline = models.DateTimeField()
    eligibility = models.CharField(max_length=120)
    benefit = models.CharField(max_length=240)
    description = models.CharField(max_length=600)
    capacity = models.PositiveSmallIntegerField()
    pairs = models.BooleanField(default=False)
    mentor = models.ForeignKey(Mentor, null=True, blank=True, on_delete=models.PROTECT)
    question = models.CharField(max_length=500, blank=True)
    criteria = models.CharField(max_length=300, blank=True)
    decision = models.CharField(max_length=100, blank=True)
    art = models.SlugField(default="web")

    @property
    def selective(self):
        return bool(self.question)

    @property
    def closed(self):
        return self.deadline <= timezone.now()

    @property
    def remaining(self):
        if self.selective:
            taken = self.applications.filter(status="accepted").count()
        else:
            registrations = self.applications.filter(status="registered")
            taken = (
                registrations.count()
                + registrations.filter(partner__isnull=False).count()
            )
        return max(0, self.capacity - taken)


class Competition(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT)
    title = models.CharField(max_length=100)
    topic = models.CharField(max_length=100, blank=True)
    criteria = models.CharField(max_length=300)
    reward = models.CharField(max_length=200)
    deadline = models.DateTimeField()
    closed_early = models.BooleanField(default=False)
    winner = models.OneToOneField(
        "Application",
        null=True,
        on_delete=models.PROTECT,
        related_name="won_competition",
    )

    @property
    def closed(self):
        return self.closed_early or self.deadline <= timezone.now()


class Applications(models.QuerySet):
    def opportunities(self):
        return self.filter(offer__isnull=False)

    def ideas(self):
        return self.filter(offer__isnull=True)

    def with_mentor(self, mentor):
        return self.filter(Q(offer__mentor=mentor) | Q(idea_mentor=mentor))

    def for_student(self, student):
        return self.filter(Q(student=student) | Q(partner=student))


class Application(models.Model):
    STATUSES = (
        ("invited", "Čeka se potvrda para"),
        ("submitted", "Na pregledu"),
        ("accepted", "Prihvaćeno"),
        ("declined", "Nije odabrano"),
        ("registered", "Mesto je potvrđeno"),
        ("feedback", "Stigao je savet"),
        ("withdrawn", "Povučeno"),
    )
    offer = models.ForeignKey(
        Offer, null=True, on_delete=models.PROTECT, related_name="applications"
    )
    # Student-led requests reference the author's project instead of a posted offer.
    idea_company = models.ForeignKey(Company, null=True, on_delete=models.PROTECT)
    idea_mentor = models.ForeignKey(Mentor, null=True, on_delete=models.PROTECT)
    competition = models.ForeignKey(
        Competition, null=True, on_delete=models.PROTECT, related_name="entries"
    )
    student = models.ForeignKey(Student, on_delete=models.PROTECT)
    partner = models.ForeignKey(
        Student,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="invitations",
    )
    answer = models.TextField(max_length=1200, blank=True)
    contribution = models.CharField(max_length=200, blank=True)
    partner_contribution = models.CharField(max_length=200, blank=True)
    project = models.ForeignKey(
        "Project",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="shared_with",
    )
    share_notes = models.BooleanField(default=False)
    partner_notes = models.BooleanField(default=False)
    status = models.CharField(max_length=16, choices=STATUSES, default="submitted")
    feedback = models.CharField(max_length=300, blank=True)
    reviewed = models.BooleanField(default=False)
    delivered = models.BooleanField(default=False)
    objects = Applications.as_manager()

    class Meta:
        constraints = (
            models.CheckConstraint(
                condition=(
                    Q(
                        offer__isnull=False,
                        idea_company__isnull=True,
                        competition__isnull=True,
                        idea_mentor__isnull=True,
                    )
                    | Q(
                        offer__isnull=True,
                        idea_company__isnull=False,
                        project__isnull=False,
                        partner__isnull=True,
                    )
                ),
                name="offer_or_idea_request",
            ),
            models.UniqueConstraint(
                fields=["competition", "student"],
                name="one_pitch_per_competition",
            ),
            models.UniqueConstraint(
                fields=["project", "idea_company"],
                condition=Q(offer__isnull=True, competition__isnull=True),
                name="one_direct_review_per_company",
            ),
            models.UniqueConstraint(
                fields=["offer", "student"], name="one_entry_per_offer"
            ),
            models.CheckConstraint(
                condition=~Q(student=models.F("partner")), name="distinct_partners"
            ),
        )

    @property
    def mentor(self):
        return self.offer.mentor if self.offer_id else self.idea_mentor

    @property
    def company(self):
        return self.offer.company if self.offer_id else self.idea_company

    @property
    def title(self):
        return self.offer.title if self.offer_id else self.project.title

    @property
    def question(self):
        return self.offer.question if self.offer_id else self.project.idea_question

    @property
    def members(self):
        return [self.student, self.partner] if self.partner_id else [self.student]

    @property
    def active(self):
        return self.status not in ("withdrawn", "declined")


class Project(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    title = models.CharField(max_length=100)
    body = models.TextField()
    idea_question = models.CharField(max_length=240, blank=True)
    application = models.ForeignKey(
        Application,
        null=True,
        blank=True,
        related_name="projects",
        on_delete=models.SET_NULL,
    )
    revision = models.TextField(blank=True)
    contribution = models.CharField(max_length=200, blank=True)


class Note(models.Model):
    application = models.ForeignKey(Application, on_delete=models.PROTECT)
    student = models.ForeignKey(Student, on_delete=models.PROTECT)
    body = models.CharField(max_length=300)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = (
            models.UniqueConstraint(
                fields=["application", "student"], name="one_note_per_member"
            ),
        )
