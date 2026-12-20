from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone


class CourseOffering(models.Model):

    course = models.ForeignKey(
        "academics.Course",
        on_delete=models.PROTECT,
        related_name="offerings",
    )

    term = models.ForeignKey(
        "academics.Term",
        on_delete=models.PROTECT,
        related_name="offerings",
    )

    professor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="owned_offerings",
        limit_choices_to={"role": "professor"},
    )

    join_code = models.CharField(
        max_length=6,
        unique=True,
        null=True,
        blank=True,
        validators=[
            RegexValidator(
                r"\A[A-HJKMNP-Z2-9]{6}\Z"
            ),
        ],
    )

    telegram_link = models.URLField(
        max_length=500,
        null=True,
        blank=True,
    )

    is_cancelled = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:

        ordering = ["-created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["course", "term", "professor"],
                name="courses_unique_offering",
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(join_code__isnull=True)
                    | models.Q(
                        join_code__regex=r"^[A-HJKMNP-Z2-9]{6}$"
                    )
                ),
                name="courses_valid_join_code",
            ),
        ]

    def clean(self):

        super().clean()

        self.join_code = self.join_code or None

        if self.professor_id:

            User = get_user_model()

            if not User.objects.filter(
                pk=self.professor_id,
                role="professor",
            ).exists():

                raise ValidationError({
                    "professor": (
                        "Only professors can own course offerings."
                    )
                })

    @property
    def enrollment_open(self):

        return (
            self.term.is_active
            and not self.is_cancelled
            and self.join_code is not None
        )

    def __str__(self):

        return (
            f"{self.course.name} - "
            f"{self.professor.full_name} - "
            f"{self.term.code}"
        )


class Membership(models.Model):

    class Status(models.TextChoices):

        ACTIVE = "active", "Active"
        DROPPED = "dropped", "Dropped"
        REMOVED = "removed", "Removed"

    class EnrollmentSource(models.TextChoices):

        JOIN_CODE = "join_code", "Join code"
        CLASS_LIST = "class_list", "Class list"
        MANUAL = "manual", "Manual"

    offering = models.ForeignKey(
        CourseOffering,
        on_delete=models.PROTECT,
        related_name="memberships",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="memberships",
        limit_choices_to={"role": "student"},
    )

    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.ACTIVE,
    )

    enrollment_source = models.CharField(
        max_length=10,
        choices=EnrollmentSource.choices,
    )

    joined_at = models.DateTimeField(
        default=timezone.now,
    )

    status_changed_at = models.DateTimeField(
        default=timezone.now,
    )

    class Meta:

        constraints = [
            models.UniqueConstraint(
                fields=["offering", "user"],
                name="courses_unique_membership",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "active",
                        "dropped",
                        "removed",
                    ]
                ),
                name="courses_valid_membership_status",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    enrollment_source__in=[
                        "join_code",
                        "class_list",
                        "manual",
                    ]
                ),
                name="courses_valid_enrollment_source",
            ),
        ]

    def clean(self):

        super().clean()

        if self.user_id:

            User = get_user_model()

            if not User.objects.filter(
                pk=self.user_id,
                role="student",
            ).exists():

                raise ValidationError({
                    "user": "Only students can enroll."
                })

    def __str__(self):

        return (
            f"{self.user.full_name} - "
            f"{self.offering.course.name}"
        )