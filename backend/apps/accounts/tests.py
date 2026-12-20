from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase
from django.contrib.auth import authenticate
from .backends import IdentifierBackend
from apps.academics.models import Major

from .models import User, StudentNumberSettings
from django.test import Client

from datetime import timedelta

from django.utils import timezone
from django.core.cache import cache

from .models import InviteCode
from .service import issue_professor_invite, hash_invite_code
from django.contrib.sessions.models import Session

from unittest.mock import patch
from django.core.management import call_command, CommandError
from django.test import override_settings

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

class AuthenticationBackendTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.password = "Az!2026LearnPython"

        cls.major = Major.objects.create(
            name="Computer Engineering",
        )

        cls.student = User.objects.create_user(
            role=User.Role.STUDENT,
            full_name="Test Student",
            student_number="40312345678",
            major=cls.major,
            password=cls.password,
        )

        cls.professor = User.objects.create_user(
            role=User.Role.PROFESSOR,
            full_name="Test Professor",
            username="Professor01",
            password=cls.password,
        )

        cls.admin = User.objects.create_superuser(
            username="admin01",
            full_name="Test Admin",
            password=cls.password,
        )

    def test_student_authentication(self):

        user = authenticate(
            identifier=self.student.student_number,
            password=self.password,
        )

        self.assertEqual(user, self.student)

    def test_professor_authentication(self):

        user = authenticate(
            identifier="PROFESSOR01",
            password=self.password,
        )

        self.assertEqual(user, self.professor)

    def test_admin_authentication(self):

        user = authenticate(
            username="admin01",
            password=self.password,
        )

        self.assertEqual(user, self.admin)

    def test_invalid_password(self):

        user = authenticate(
            identifier=self.student.student_number,
            password="WrongPassword",
        )

        self.assertIsNone(user)

    def test_nonexistent_user(self):

        user = authenticate(
            identifier="unknown_user",
            password=self.password,
        )

        self.assertIsNone(user)

    def test_inactive_user(self):

        self.student.is_active = False
        self.student.save(update_fields=["is_active"])

        user = authenticate(
            identifier=self.student.student_number,
            password=self.password,
        )

        self.assertIsNone(user)

        backend = IdentifierBackend()

        verified_user = backend.verify_credentials(
            self.student.student_number,
            self.password,
        )

        self.assertEqual(verified_user, self.student)

        self.assertIsNone(
            backend.verify_credentials(
                self.student.student_number,
                "WrongPassword",
            )
        )

        self.assertIsNone(
            backend.get_user(self.student.pk)
        )

    def test_released_student_number(self):

        old_number = self.student.student_number

        self.student.is_active = False
        self.student.released_student_number = old_number
        self.student.student_number = None

        self.student.full_clean()
        self.student.save()

        user = authenticate(
            identifier=old_number,
            password=self.password,
        )

        self.assertIsNone(user)

    def test_settings_change_preserves_login(self):

        settings = StudentNumberSettings.get_current()

        settings.digits = 12
        settings.full_clean()
        settings.save()

        user = authenticate(
            identifier=self.student.student_number,
            password=self.password,
        )

        self.assertEqual(user, self.student)


class AuthenticationAPITests(TestCase):

    def test_invalid_credentials(self):

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        for identifier in (
            self.student.student_number,
            "unknown_user",
        ):
            with self.subTest(identifier=identifier):

                response = self.client.post(
                    "/api/v1/auth/login/",
                    {
                        "identifier": identifier,
                        "password": "WrongPassword",
                    },
                    content_type="application/json",
                    HTTP_X_CSRFTOKEN=token,
                )

                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.json()["code"],
                    "INVALID_CREDENTIALS",
                )

    def test_inactive_login(self):

        self.student.is_active = False
        self.student.save(update_fields=["is_active"])

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        for password, status, code in (
            (self.password, 403, "ACCOUNT_INACTIVE"),
            ("WrongPassword", 400, "INVALID_CREDENTIALS"),
        ):
            with self.subTest(code=code):

                response = self.client.post(
                    "/api/v1/auth/login/",
                    {
                        "identifier": self.student.student_number,
                        "password": password,
                    },
                    content_type="application/json",
                    HTTP_X_CSRFTOKEN=token,
                )

                self.assertEqual(response.status_code, status)
                self.assertEqual(response.json()["code"], code)

    def test_missing_password(self):

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "identifier": self.student.student_number,
            },
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "REQUIRED_FIELD",
        )
        self.assertEqual(response.json()["field"], "password")

    @classmethod
    def setUpTestData(cls):

        cls.password = "Az!2026LearnPython"

        cls.major = Major.objects.create(
            name="Computer Engineering",
        )

        cls.student = User.objects.create_user(
            role=User.Role.STUDENT,
            full_name="Test Student",
            student_number="40312345678",
            major=cls.major,
            password=cls.password,
        )

    def setUp(self):

        self.client = Client(
            enforce_csrf_checks=True,
        )

    def test_get_csrf(self):

        response = self.client.get(
            "/api/v1/auth/csrf/",
        )

        self.assertEqual(response.status_code, 200)

        self.assertTrue(response.json()["csrf_token"])

        self.assertIn("csrftoken", response.cookies)

    def test_csrf_response_not_cached(self):

        response = self.client.get(
            "/api/v1/auth/csrf/",
        )

        self.assertIn(
            "no-store",
            response.headers["Cache-Control"],
        )

    def test_login_without_csrf(self):

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "identifier": self.student.student_number,
                "password": self.password,
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

        self.assertEqual(
            response.json()["code"],
            "CSRF_FAILED",
        )

    def test_successful_login(self):

        csrf_response = self.client.get(
            "/api/v1/auth/csrf/",
        )

        token = csrf_response.json()["csrf_token"]

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "identifier": self.student.student_number,
                "password": self.password,
            },
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["id"],
            self.student.id,
        )

        self.assertIn("sessionid", response.cookies)

        self.assertEqual(
            self.client.session["_auth_user_id"],
            str(self.student.pk),
        )
    def login_student(self):

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        response = self.client.post(
            "/api/v1/auth/login/",
            {
                "identifier": self.student.student_number,
                "password": self.password,
            },
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 200)

        return token

    def test_me_without_session(self):

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(
            response.json()["code"],
            "NOT_AUTHENTICATED",
        )

    def test_logout_without_session(self):

        response = self.client.post(
            "/api/v1/auth/logout/",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(
            response.json()["code"],
            "NOT_AUTHENTICATED",
        )

    def test_me_with_session(self):

        self.login_student()

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["id"], self.student.pk)
        self.assertEqual(response.json()["role"], "student")
        self.assertNotIn("password", response.json())

    def test_logout_without_csrf(self):

        self.login_student()

        response = self.client.post(
            "/api/v1/auth/logout/",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json()["code"],
            "CSRF_FAILED",
        )

    def test_successful_logout(self):

        self.login_student()

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        response = self.client.post(
            "/api/v1/auth/logout/",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.content, b"")

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 401)

    def test_inactive_session(self):

        self.login_student()

        self.student.is_active = False
        self.student.save(update_fields=["is_active"])

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 401)

    def test_csrf_rotation_after_login(self):

        old_token = self.login_student()

        response = self.client.post(
            "/api/v1/auth/logout/",
            HTTP_X_CSRFTOKEN=old_token,
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json()["code"],
            "CSRF_FAILED",
        )
    def register_student(self, **overrides):

        data = {
            "full_name": "New Student",
            "student_number": "40412345678",
            "major_id": self.major.pk,
            "password": self.password,
            "password_confirm": self.password,
        }

        data.update(overrides)

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        return self.client.post(
            "/api/v1/auth/students/",
            data,
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

    def test_student_registration(self):

        response = self.register_student()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["role"], "student")

        user = User.objects.get(student_number="40412345678")

        self.assertTrue(user.check_password(self.password))
        self.assertIn("sessionid", response.cookies)
        self.assertEqual(
            self.client.session["_auth_user_id"],
            str(user.pk),
        )

    def test_student_registration_duplicate_number(self):

        response = self.register_student(
            student_number=self.student.student_number,
        )

        self.assertEqual(response.status_code, 409)
        self.assertEqual(
            response.json()["code"],
            "STUDENT_NUMBER_ALREADY_EXISTS",
        )

    def test_student_registration_invalid_number(self):

        response = self.register_student(
            student_number="1234",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_STUDENT_NUMBER",
        )

    def test_student_registration_invalid_major(self):

        response = self.register_student(
            major_id=999999,
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_MAJOR",
        )

    def test_student_registration_password_mismatch(self):

        response = self.register_student(
            password_confirm="DifferentPassword123",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "PASSWORD_MISMATCH",
        )

    def test_student_registration_weak_password(self):

        response = self.register_student(
            password="12345678",
            password_confirm="12345678",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_PASSWORD",
        )

    def test_student_registration_without_csrf(self):

        response = self.client.post(
            "/api/v1/auth/students/",
            {},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json()["code"],
            "CSRF_FAILED",
        )

    def test_student_registration_empty_name(self):

        response = self.register_student(
            full_name="",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "REQUIRED_FIELD",
        )
    def test_expired_session(self):

        self.login_student()

        Session.objects.filter(
            session_key=self.client.session.session_key,
        ).update(
            expire_date=timezone.now() - timedelta(seconds=1),
        )

        response = self.client.get("/api/v1/auth/me/")

        self.assertEqual(response.status_code, 401)

        
class ProfessorRegistrationTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.password = "Az!2026LearnPython"

        cls.admin = User.objects.create_superuser(
            username="admin01",
            full_name="Test Admin",
            password=cls.password,
        )

    def setUp(self):

        cache.delete(
            "throttle_professor_registration_127.0.0.1"
        )

        self.client = Client(enforce_csrf_checks=True)

        self.code, self.invite = issue_professor_invite(
            self.admin,
        )

    def register_professor(self, **overrides):

        data = {
            "invite_code": self.code,
            "full_name": "Test Professor",
            "username": "professor01",
            "password": self.password,
            "password_confirm": self.password,
        }

        data.update(overrides)

        token = self.client.get(
            "/api/v1/auth/csrf/",
        ).json()["csrf_token"]

        return self.client.post(
            "/api/v1/auth/professors/",
            data,
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

    def test_invitation_generated(self):

        self.assertEqual(len(self.code), 10)

        self.assertNotEqual(
            self.invite.code_hash,
            self.code,
        )

        self.assertEqual(
            self.invite.code_hash,
            hash_invite_code(self.code),
        )

        self.assertEqual(
            self.invite.masked_code,
            "******" + self.code[-4:],
        )

    def test_successful_registration(self):

        response = self.register_professor()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["role"], "professor")

        self.invite.refresh_from_db()

        self.assertIsNotNone(self.invite.used_at)

        self.assertEqual(
            self.invite.used_by.username,
            "professor01",
        )

        self.assertIn("sessionid", response.cookies)

    def test_reused_invitation(self):

        self.assertEqual(
            self.register_professor().status_code,
            201,
        )

        response = self.register_professor(
            username="professor02",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_INVITE_CODE",
        )

    def test_invalid_invitation(self):

        response = self.register_professor(
            invite_code="!!!!!!!!!!",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_INVITE_CODE",
        )

    def test_expired_invitation(self):

        self.invite.expires_at = (
            timezone.now() - timedelta(days=1)
        )
        self.invite.save()

        response = self.register_professor()

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_INVITE_CODE",
        )

    def test_revoked_invitation(self):

        self.invite.revoked_at = timezone.now()
        self.invite.save()

        response = self.register_professor()

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["code"],
            "INVALID_INVITE_CODE",
        )

    def test_duplicate_username(self):

        User.objects.create_user(
            username="PROFESSOR01",
            full_name="Existing Professor",
            role=User.Role.PROFESSOR,
            password=self.password,
        )

        response = self.register_professor()

        self.assertEqual(response.status_code, 409)
        self.assertEqual(
            response.json()["code"],
            "USERNAME_ALREADY_EXISTS",
        )

        self.invite.refresh_from_db()
        self.assertIsNone(self.invite.used_by)

    def test_invalid_password_does_not_consume_invite(self):

        response = self.register_professor(
            password="12345678",
            password_confirm="12345678",
        )

        self.assertEqual(response.status_code, 400)

        self.invite.refresh_from_db()

        self.assertIsNone(self.invite.used_at)
        self.assertIsNone(self.invite.used_by)

    def test_registration_rate_limit(self):

        for _ in range(20):

            response = self.register_professor(
                invite_code="!!!!!!!!!!",
            )

            self.assertEqual(response.status_code, 400)

        response = self.register_professor()

        self.assertEqual(response.status_code, 429)
        self.assertEqual(
            response.json()["code"],
            "RATE_LIMITED",
        )
        
@override_settings(DEBUG=True)
class DemoDataTests(TestCase):

    password = "Az!2026DemoTesting"

    def run_seed(self):

        with patch(
            "apps.accounts.management.commands.seed_demo.getpass",
            side_effect=[self.password, self.password],
        ):
            call_command("seed_demo")

    def test_create_demo_data(self):

        self.run_seed()

        self.assertEqual(Major.objects.count(), 4)

        self.assertEqual(
            User.objects.filter(role="student").count(),
            2,
        )

        self.assertEqual(
            User.objects.filter(role="professor").count(),
            2,
        )

        for user in User.objects.all():

            self.assertTrue(
                user.check_password(self.password)
            )

            self.assertFalse(user.is_staff)
            self.assertFalse(user.is_superuser)

    def test_seed_is_idempotent(self):

        self.run_seed()

        user_ids = list(
            User.objects.order_by("pk")
            .values_list("pk", flat=True)
        )

        self.run_seed()

        self.assertEqual(User.objects.count(), 4)
        self.assertEqual(Major.objects.count(), 4)

        self.assertEqual(
            list(
                User.objects.order_by("pk")
                .values_list("pk", flat=True)
            ),
            user_ids,
        )

    @override_settings(DEBUG=False)
    def test_seed_is_disabled_in_production(self):

        with self.assertRaises(CommandError):
            call_command("seed_demo")

        self.assertEqual(User.objects.count(), 0)

    def test_password_mismatch(self):

        with patch(
            "apps.accounts.management.commands.seed_demo.getpass",
            side_effect=[
                self.password,
                "DifferentPassword123!",
            ],
        ):
            with self.assertRaises(CommandError):
                call_command("seed_demo")

        self.assertEqual(User.objects.count(), 0)

    def test_existing_account_is_not_overwritten(self):

        existing_user = User.objects.create_user(
            role=User.Role.PROFESSOR,
            username="demo_professor1",
            full_name="Existing Professor",
            password=self.password,
        )

        with self.assertRaises(CommandError):
            self.run_seed()

        existing_user.refresh_from_db()

        self.assertEqual(
            existing_user.full_name,
            "Existing Professor",
        )

        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(Major.objects.count(), 0)