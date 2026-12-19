from django.db import models


class Major(models.Model):
    name = models.CharField(
        max_length=100,
        unique=True,
    )

    class Meta:
        ordering = ["name", "id"]

    def __str__(self):
        return self.name