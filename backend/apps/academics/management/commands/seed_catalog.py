from django.conf import settings
from django.core.management.base import BaseCommand
from django.core.management.base import CommandError
from django.db import transaction

from apps.academics.models import Term, Course


class Command(BaseCommand):

    help = "Create demo terms and reference courses."

    def handle(self, *args, **options):

        if not settings.DEBUG:

            raise CommandError(
                "Demo data is only allowed in development."
            )

        with transaction.atomic():

            term = Term.objects.filter(
                is_active=True
            ).first()

            if term is None:

                if Term.objects.filter(code="4051").exists():

                    raise CommandError(
                        "Demo term already exists but is archived."
                    )

                term = Term.objects.create(
                    code="4051",
                    is_active=True,
                )

            courses = [
                ("CS101", "Algorithm Design"),
                ("CS102", "Database Systems"),
                ("CS103", "Computer Networks"),
            ]

            for code, name in courses:

                Course.objects.get_or_create(
                    code=code,
                    defaults={"name": name},
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Demo catalog is ready."
            )
        )

        self.stdout.write(
            f"Current term: {term.code}"
        )