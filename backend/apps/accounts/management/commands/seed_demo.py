from getpass import getpass

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.academics.models import Major
from apps.accounts.models import StudentNumberSettings


User = get_user_model()


class Command(BaseCommand):

    help = "Create sample accounts and majors for local development."

    def handle(self, *args, **options):

        if not settings.DEBUG:
            raise CommandError(
                "Demo data can only be created in development mode."
            )

        password = getpass("Demo accounts password: ")
        confirm = getpass("Confirm password: ")

        if password != confirm:
            raise CommandError("Passwords do not match.")

        try:
            with transaction.atomic():

                for name in [
                    "Computer Engineering",
                    "Computer Science",
                    "Electrical Engineering",
                    "Mathematics",
                ]:
                    Major.objects.get_or_create(name=name)

                major = Major.objects.get(
                    name="Computer Engineering"
                )

                config = StudentNumberSettings.get_current()

                year = min(
                    max(403, config.min_year),
                    config.max_year,
                )

                student_numbers = [
                    f"{year}{index:0{config.digits - 3}d}"
                    for index in (1, 2)
                ]

                for index, number in enumerate(
                    student_numbers, start=1
                ):
                    self.ensure_user(
                        password=password,
                        lookup={"student_number": number},
                        full_name=f"TAHub Demo Student {index}",
                        role=User.Role.STUDENT,
                        major=major,
                    )

                for index in (1, 2):

                    self.ensure_user(
                        password=password,
                        lookup={
                            "username__iexact":
                                f"demo_professor{index}"
                        },
                        username=f"demo_professor{index}",
                        full_name=f"TAHub Demo Professor {index}",
                        role=User.Role.PROFESSOR,
                    )

        except ValidationError as error:
            raise CommandError(str(error))

        self.stdout.write(
            self.style.SUCCESS("Demo data is ready.")
        )

        self.stdout.write("\nStudents:")

        for number in student_numbers:
            self.stdout.write(number)

        self.stdout.write("\nProfessors:")
        self.stdout.write("demo_professor1")
        self.stdout.write("demo_professor2")

    def ensure_user(
        self, password, lookup, **fields
    ):

        user = User.objects.filter(**lookup).first()

        if user is not None:

            if (
                any(
                    getattr(user, key) != value
                    for key, value in fields.items()
                )
                or not user.is_active
            ):
                raise CommandError(
                    "An existing account conflicts with demo data."
                )

            if not user.check_password(password):
                raise CommandError(
                    "Existing demo account has a different password."
                )

            return user

        if "student_number" in lookup:
            fields["student_number"] = lookup["student_number"]

        return User.objects.create_user(
            password=password,
            **fields,
        )