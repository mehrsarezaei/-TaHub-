from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase

from apps.academics.models import Major

from .models import User, StudentNumberSettings


class UserModelTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.major = Major.objects.create(
            name="Computer Engineering"
        )

        cls.password = "Az!2026LearnPython"

    def create_student(self, **overrides):
        data = {
            "role": User.Role.STUDENT,
            "full_name": "Test Student",
            "student_number": "40312345678",
            "major": self.major,
            "password": self.password,
        }

        data.update(overrides)

        return User.objects.create_user(**data)

    def test_create_valid_student(self):
        user = self.create_student()

        self.assertIsNotNone(user.pk)
        self.assertEqual(user.role, User.Role.STUDENT)
        self.assertEqual(user.student_number, "40312345678")
        self.assertEqual(user.major, self.major)
        self.assertIsNone(user.username)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertTrue(user.is_active)

    def test_password_is_hashed(self):
        user = self.create_student()

        self.assertNotEqual(user.password, self.password)
        self.assertTrue(user.check_password(self.password))

    def test_invalid_student_number_length(self):
        with self.assertRaises(ValidationError):
            self.create_student(
                student_number="4031234567",
            )

    def test_invalid_student_admission_year(self):
        with self.assertRaises(ValidationError):
            self.create_student(
                student_number="39612345678",
            )

    def test_student_number_with_letters(self):
        with self.assertRaises(ValidationError):
            self.create_student(
                student_number="4031234567A",
            )

    def test_duplicate_student_number(self):
        self.create_student()

        with self.assertRaises(ValidationError):
            self.create_student()

    def test_student_without_major(self):
        with self.assertRaises(ValidationError):
            self.create_student(major=None)

    def test_create_professor(self):
        professor = User.objects.create_user(
            username="professor01",
            password=self.password,
            full_name="Test Professor",
            role=User.Role.PROFESSOR,
        )

        self.assertEqual(professor.role, User.Role.PROFESSOR)
        self.assertIsNone(professor.student_number)
        self.assertIsNone(professor.major)
        self.assertFalse(professor.is_staff)

    def test_case_insensitive_username(self):
        User.objects.create_user(
            username="Professor01",
            password=self.password,
            full_name="First Professor",
            role=User.Role.PROFESSOR,
        )

        with self.assertRaises(ValidationError):
            User.objects.create_user(
                username="professor01",
                password=self.password,
                full_name="Second Professor",
                role=User.Role.PROFESSOR,
            )

    def test_create_superuser(self):
        admin = User.objects.create_superuser(
            username="admin01",
            password=self.password,
            full_name="Test Admin",
        )

        self.assertEqual(admin.role, User.Role.ADMIN)
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)
        self.assertTrue(admin.is_active)

    def test_database_rejects_student_staff_privileges(self):
        user = self.create_student()

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.filter(pk=user.pk).update(
                    is_staff=True
                )

    def test_major_is_protected(self):
        self.create_student()

        with self.assertRaises(ProtectedError):
            self.major.delete()

    def test_released_student_number_can_be_reused(self):
        old_user = self.create_student()

        old_user.is_active = False
        old_user.released_student_number = old_user.student_number
        old_user.student_number = None

        old_user.full_clean()
        old_user.save()

        new_user = self.create_student()

        self.assertNotEqual(old_user.pk, new_user.pk)
        self.assertEqual(
            new_user.student_number,
            old_user.released_student_number,
        )

    def test_settings_change_preserves_existing_student(self):
        user = self.create_student()

        settings = StudentNumberSettings.get_current()
        settings.digits = 12
        settings.full_clean()
        settings.save()

        user.full_name = "Updated Name"
        user.full_clean()
        user.save()

        with self.assertRaises(ValidationError):
            self.create_student(
                student_number="40412345678",
            )

        new_user = self.create_student(
            student_number="404123456789",
        )

        self.assertEqual(len(new_user.student_number), 12)


class StudentNumberSettingsTests(TestCase):

    def test_default_settings(self):
        settings = StudentNumberSettings.get_current()

        self.assertEqual(settings.pk, 1)
        self.assertEqual(settings.digits, 11)
        self.assertEqual(settings.min_year, 397)
        self.assertEqual(settings.max_year, 410)

    def test_invalid_digits(self):
        settings = StudentNumberSettings.get_current()
        settings.digits = 21

        with self.assertRaises(ValidationError):
            settings.full_clean()

    def test_invalid_year_range(self):
        settings = StudentNumberSettings.get_current()

        settings.min_year = 420
        settings.max_year = 410

        with self.assertRaises(ValidationError):
            settings.full_clean()

    def test_settings_singleton_constraint(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                StudentNumberSettings.objects.create(pk=2)