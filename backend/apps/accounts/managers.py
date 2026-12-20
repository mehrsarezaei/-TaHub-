from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError


class UserManager(BaseUserManager):

    def _create_user(self, username, password, **extra_fields):

        if not password or not 8 <= len(password) <= 64:
            raise ValidationError(
                "Password must be between 8 and 64 characters."
            )

        user = self.model(
            username=username or None,
            **extra_fields,
        )

        validate_password(password, user)

        user.set_password(password)
        user.full_clean()
        user.save(using=self._db)

        return user

    def create_user(self, username=None, password=None, **extra_fields):

        role = extra_fields.get("role")

        if role not in ("student", "professor"):
            raise ValueError("Invalid role for a regular user.")

        extra_fields["is_staff"] = False
        extra_fields["is_superuser"] = False

        return self._create_user(
            username,
            password,
            **extra_fields,
        )

    def create_superuser(self, username, password=None, **extra_fields):

        extra_fields["role"] = "admin"
        extra_fields["is_staff"] = True
        extra_fields["is_superuser"] = True
        extra_fields["is_active"] = True

        return self._create_user(
            username,
            password,
            **extra_fields,
        )