from django.core.validators import RegexValidator
from django.db import models
from django.db.models.functions import Upper


class Major(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True,
    )

    class Meta:
        ordering = ["name", "id"]

    def __str__(self):
        return self.name


class Term(models.Model):

    code = models.CharField(
        max_length=4,
        unique=True,
        validators=[
            RegexValidator(r"\A[2-9][0-9]{3}\Z"),
        ],
    )

    is_active = models.BooleanField(default=False)

    class Meta:

        ordering = ["-code"]

        constraints = [
            models.UniqueConstraint(
                fields=["is_active"],
                condition=models.Q(is_active=True),
                name="academics_one_active_term",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    code__regex=r"^[2-9][0-9]{3}$"
                ),
                name="academics_term_valid_code",
            ),
        ]

    def __str__(self):
        return self.code

class Course(models.Model):

    code = models.CharField(
        max_length=50,
        unique=True,
    )

    name = models.CharField(max_length=150)

    class Meta:

        ordering = ["name", "id"]

        constraints = [
            models.CheckConstraint(
                condition=(
                    ~models.Q(code="")
                    & models.Q(code=Upper("code"))
                ),
                name="academics_course_valid_code",
            ),

            models.CheckConstraint(
                condition=~models.Q(name=""),
                name="academics_course_name_required",
            ),
        ]

    def clean(self):

        super().clean()

        self.code = (self.code or "").strip().upper()
        self.name = (self.name or "").strip()

    def __str__(self):
        return f"{self.code} - {self.name}"