from datetime import datetime, time, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from korak.models import Company, Competition, Mentor, Offer, Slot, Student


def demo_company(name, previous_name, mentor):
    # Keep the original foreign keys so existing reviews and meetings still work.
    previous = Company.objects.filter(name=previous_name, mentor__name=mentor).first()
    if previous and not Company.objects.filter(name=name).exists():
        previous.name = name
        previous.save(update_fields=["name"])
        return previous, True
    return Company.objects.get_or_create(name=name)[0], False


def seed_example(model, company, title, previous_title, upgrading, defaults):
    if upgrading:
        previous = model.objects.filter(company=company, title=previous_title)
        if model == Competition:
            # Never change the terms of an existing entry or reopen a closed contest.
            previous = previous.filter(
                entries__isnull=True, closed_early=False, deadline__gt=timezone.now()
            )
        elif title != previous_title:
            previous = previous.filter(applications__isnull=True)
        copy_fields = {
            key: value
            for key, value in defaults.items()
            if key in {"topic", "description", "benefit", "art", "criteria", "reward"}
        }
        previous.update(title=title, **copy_fields)
    model.objects.get_or_create(company=company, title=title, defaults=defaults)


class Command(BaseCommand):
    help = "Add fictional profiles, three offers and mentor openings without resetting existing data."

    @transaction.atomic
    def handle(self, *args, **kwargs):
        today = timezone.localdate()
        for name in ("Mina", "Vuk", "Sara", "Andrej", "Lea"):
            Student.objects.get_or_create(name=name)
        nordeus, upgrade_games = demo_company("Nordeus", "Studio Krug", "Una")
        most, upgrade_web = demo_company("Most Softver", "Studio Most", "Luka")
        if upgrade_web:
            most.mentor_set.filter(name="Luka", specialty="Analiza podataka").update(
                specialty="Veb razvoj"
            )
        for company, name, topic, hour in [
            (nordeus, "Una", "Dizajn igre", 17),
            (most, "Luka", "Veb razvoj", 18),
        ]:
            mentor, _ = Mentor.objects.get_or_create(
                name=name, defaults={"specialty": topic}
            )
            if not mentor.company_id:
                mentor.company = company
                mentor.save(update_fields=["company"])
            if not mentor.slot_set.filter(start__gt=timezone.now()).exists():
                for minute in (0, 30):
                    start = timezone.make_aware(
                        datetime.combine(today + timedelta(days=9), time(hour, minute))
                    )
                    Slot.objects.create(mentor=mentor, start=start)
        deadline = timezone.make_aware(
            datetime.combine(today + timedelta(days=6), time(20))
        )
        decision = (today + timedelta(days=7)).strftime("%d.%m. do 18 h")
        date = (today + timedelta(days=9)).strftime("%d.%m.")
        common = {"deadline": deadline, "eligibility": "Svi srednjoškolci"}
        seed_example(
            Offer,
            nordeus,
            "Dizajn video-igara",
            "Dizajn video-igara",
            upgrade_games,
            defaults=dict(
                **common,
                kind="workshop",
                art="game",
                topic="Razvoj igara",
                location="Onlajn",
                schedule=f"{date} · 30 min",
                capacity=2,
                pairs=True,
                mentor=nordeus.mentor_set.get(name="Una"),
                description="Tvoj tim je izgubio 2:1. Osmisli ekran u mobilnoj igri koji početniku pomaže da nauči iz poraza.",
                benefit="Mentorski rad sa dizajnerkom igara",
                decision=decision,
                question="Izgubio si utakmicu 2:1. Početnik želi da razume grešku, a iskusan igrač želi odmah revanš. Koja dva dugmeta bi prikazao i kako bi proverio da li su jasna?",
                criteria="Kome rešenje pomaže, kako radi i kako bi ga testirao. Dovoljno je nekoliko rečenica.",
            ),
        )
        seed_example(
            Offer,
            most,
            "Lov na bagove",
            "Dan otvorenog studija",
            upgrade_web,
            defaults=dict(
                **common,
                kind="event",
                art="qa",
                topic="Testiranje softvera",
                location="Beograd",
                schedule=f"{date} · 12–13 h",
                capacity=20,
                pairs=True,
                description="Pronađi grešku u probnoj aplikaciji i pokaži programeru kako da je ponovi. Predznanje nije potrebno.",
                benefit="Besplatna vežba sa timom za testiranje",
            ),
        )
        seed_example(
            Offer,
            most,
            "Veb razvoj",
            "Veb razvoj",
            upgrade_web,
            defaults=dict(
                **common,
                kind="internship",
                art="web",
                topic="Veb razvoj",
                location="Onlajn",
                schedule=f"Od {date} · 2 nedelje",
                capacity=2,
                mentor=most.mentor_set.get(name="Luka"),
                description="Uz mentora napravi veb obrazac koji čuva domaći kad veza pukne. Radićeš dva sata dnevno.",
                benefit="Plaćena praksa · 20.000 RSD",
                decision=decision,
                question="Veza puca dok šalješ domaći, deset sekundi pre roka. Šta bi prikazao učeniku i kako bi sprečio da izgubi rad?",
                criteria="Očuvanje rada i jasna informacija o tome da li je rad stigao.",
            ),
        )
        seed_example(
            Competition,
            nordeus,
            "Prvi minut igre",
            "Ideja bez granica",
            upgrade_games,
            defaults={
                "topic": "Mobilne igre",
                "criteria": "Osmisli prvih 60 sekundi mobilne igre. Kako će igrač otkriti pravila bez čitanja uputstva? Opiši prvi potez, reakciju igre i kako bi proverio da li je igrač razumeo cilj.",
                "reward": "Pregled prototipa sa timom za razvoj igara",
                "deadline": deadline,
            },
        )
        seed_example(
            Competition,
            most,
            "Ideja bez granica",
            "Škola po tvojoj meri",
            upgrade_web,
            defaults={
                "topic": "",
                "criteria": "Predloži ideju iz bilo koje oblasti. Objasni čiji problem rešavaš i kako bi isprobao prvu verziju. Dovoljna je skica ili opis.",
                "reward": "Radionica izrade prototipa sa programerima",
                "deadline": deadline + timedelta(days=1),
            },
        )
