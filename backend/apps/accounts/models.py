from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
)
from django.core.validators import (
    RegexValidator,
    MinValueValidator,
    MaxValueValidator,
)
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models.functions import Lower

from .managers import UserManager
from django.conf import settings
from django.utils import timezone

class User(AbstractBaseUser, PermissionsMixin):

    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        PROFESSOR = "professor", "Professor"
        ADMIN = "admin", "Admin"

    class Language(models.TextChoices):
        PERSIAN = "fa", "Persian"
        ENGLISH = "en", "English"

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
    )

    full_name = models.CharField(max_length=100)

    student_number = models.CharField(
        max_length=20,
        unique=True,
        null=True,
        blank=True,
        validators=[
            RegexValidator(r"\A[0-9]{4,20}\Z"),
        ],
    )

    released_student_number = models.CharField(
        max_length=20,
        null=True,
        blank=True,
        validators=[
            RegexValidator(r"\A[0-9]{4,20}\Z"),
        ],
    )

    username = models.CharField(
        max_length=50,
        unique=True,
        null=True,
        blank=True,
        validators=[
            RegexValidator(
                r"\A(?![0-9]+\Z)[A-Za-z0-9_.]{3,50}\Z"
            ),
        ],
    )

    major = models.ForeignKey(
        "academics.Major",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="students",
    )

    email = models.EmailField(
        max_length=150,
        unique=True,
        null=True,
        blank=True,
    )

    preferred_language = models.CharField(
        max_length=2,
        choices=Language.choices,
        default=Language.PERSIAN,
    )

    is_active = models.BooleanField(default=True)

    is_staff = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = "username"

    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        constraints = [
            models.UniqueConstraint(
                Lower("username"),
                name="accounts_user_username_ci_unique",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    role__in=["student", "professor", "admin"]
                ),
                name="accounts_user_valid_role",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    preferred_language__in=["fa", "en"]
                ),
                name="accounts_user_valid_language",
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(
                        role="student",
                        major__isnull=False,
                        username__isnull=True,
                    )
                    |
                    models.Q(
                        role__in=["professor", "admin"],
                        major__isnull=True,
                        username__isnull=False,
                        student_number__isnull=True,
                        released_student_number__isnull=True,
                    )
                ),
                name="accounts_user_role_fields",
            ),

            models.CheckConstraint(
                condition=(
                    ~models.Q(role="student")
                    |
                    (
                        models.Q(student_number__isnull=False)
                        & ~models.Q(student_number="")
                    )
                    |
                    (
                        models.Q(
                            is_active=False,
                            released_student_number__isnull=False,
                            student_number__isnull=True,
                        )
                        & ~models.Q(released_student_number="")
                    )
                ),
                name="accounts_user_student_number_required",
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(role="admin")
                    |
                    models.Q(
                        is_staff=False,
                        is_superuser=False,
                    )
                ),
                name="accounts_user_admin_privileges",
            ),
        ]

    def clean(self):
        super().clean()

        self.full_name = (self.full_name or "").strip()
        self.username = self.username or None
        self.student_number = self.student_number or None
        self.released_student_number = (
            self.released_student_number or None
        )
        self.email = self.email or None

        errors = {}

        if not self.full_name:
            errors["full_name"] = "Full name is required."

        if self.role == self.Role.STUDENT:

            if self.username is not None:
                errors["username"] = (
                    "Students cannot have a username."
                )

            if self.major_id is None:
                errors["major"] = (
                    "Students must have a major."
                )

            if self.student_number is None:
                if self.is_active or not self.released_student_number:
                    errors["student_number"] = (
                        "Student number is required."
                    )

        elif self.role in (self.Role.PROFESSOR, self.Role.ADMIN):

            if not self.username:
                errors["username"] = "Username is required."

            if self.major_id is not None:
                errors["major"] = (
                    "Only students can have a major."
                )

            if self.student_number is not None:
                errors["student_number"] = (
                    "Only students can have a student number."
                )

            if self.released_student_number is not None:
                errors["released_student_number"] = (
                    "Only students can have a released student number."
                )

        if self.role != self.Role.ADMIN:
            if self.is_staff or self.is_superuser:
                errors["role"] = (
                    "Only admins can have administrative privileges."
                )

        if self.role == self.Role.STUDENT and self.student_number:

            number_changed = self._state.adding

            if not number_changed:
                old_number = type(self).objects.filter(
                    pk=self.pk
                ).values_list(
                    "student_number",
                    flat=True,
                ).first()

                number_changed = old_number != self.student_number

            if number_changed:
                try:
                    settings = StudentNumberSettings.get_current()
                    settings.validate_number(self.student_number)

                except ValidationError as error:
                    errors["student_number"] = error.messages

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return self.full_name


class StudentNumberSettings(models.Model):

    id = models.PositiveSmallIntegerField(
        primary_key=True,
        default=1,
        editable=False,
    )

    digits = models.PositiveSmallIntegerField(
        default=11,
        validators=[
            MinValueValidator(4),
            MaxValueValidator(20),
        ],
    )

    min_year = models.PositiveSmallIntegerField(
        default=397,
        validators=[
            MinValueValidator(100),
            MaxValueValidator(999),
        ],
    )

    max_year = models.PositiveSmallIntegerField(
        default=410,
        validators=[
            MinValueValidator(100),
            MaxValueValidator(999),
        ],
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(id=1),
                name="student_settings_singleton",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    digits__gte=4,
                    digits__lte=20,
                ),
                name="student_settings_valid_digits",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    min_year__gte=100,
                    max_year__lte=999,
                    min_year__lte=models.F("max_year"),
                ),
                name="student_settings_valid_years",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.min_year is not None
            and self.max_year is not None
            and self.min_year > self.max_year
        ):
            raise ValidationError({
                "min_year": "Minimum year cannot exceed maximum year."
            })

    @classmethod
    def get_current(cls):
        return cls.objects.get(pk=1)

    def validate_number(self, number):

        if not number or not number.isascii() or not number.isdigit():
            raise ValidationError(
                "Student number must contain only ASCII digits."
            )

        if len(number) != self.digits:
            raise ValidationError(
                f"Student number must contain {self.digits} digits."
            )

        admission_year = int(number[:3])

        if not self.min_year <= admission_year <= self.max_year:
            raise ValidationError(
                "Invalid admission year."
            )

    def __str__(self):
        return "Student Number Settings"
class InviteCode(models.Model):

    code_hash = models.CharField(
        max_length=64,
        unique=True,
    )

    code_suffix = models.CharField(max_length=4)

    for_name = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_invite_codes",
        limit_choices_to={"role": "admin"},
    )

    used_by = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="used_invite_code",
        limit_choices_to={"role": "professor"},
    )

    expires_at = models.DateTimeField()

    used_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    revoked_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(
                        used_by__isnull=True,
                        used_at__isnull=True,
                    )
                    |
                    models.Q(
                        used_by__isnull=False,
                        used_at__isnull=False,
                    )
                ),
                name="invite_code_used_fields",
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(used_at__isnull=True)
                    |
                    models.Q(revoked_at__isnull=True)
                ),
                name="invite_code_used_or_revoked",
            ),
        ]

    @property
    def is_usable(self):

        return (
            self.used_by_id is None
            and self.used_at is None
            and self.revoked_at is None
            and self.expires_at > timezone.now()
        )

    @property
    def masked_code(self):

        return "******" + self.code_suffix

    def __str__(self):

        return self.masked_code