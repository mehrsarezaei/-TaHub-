from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.core.cache import cache
from django.db import connections
from django.test import Client, TransactionTestCase

from .models import User
from .service import issue_professor_invite


class ProfessorRegistrationConcurrencyTests(TransactionTestCase):

    def setUp(self):
        self.password = "Az!2026LearnPython"

        self.admin = User.objects.create_superuser(
            username="race_admin",
            full_name="Test Admin",
            password=self.password,
        )

        self.code, self.invite = issue_professor_invite(
            self.admin
        )

        cache.delete(
            "throttle_professor_registration_127.0.0.1"
        )

        self.addCleanup(
            cache.delete,
            "throttle_professor_registration_127.0.0.1",
        )

    def test_invite_cannot_be_used_concurrently(self):

        barrier = Barrier(2)

        def register(username):
            try:
                client = Client(enforce_csrf_checks=True)

                token = client.get(
                    "/api/v1/auth/csrf/"
                ).json()["csrf_token"]

                barrier.wait(timeout=10)

                response = client.post(
                    "/api/v1/auth/professors/",
                    {
                        "invite_code": self.code,
                        "full_name": "Test Professor",
                        "username": username,
                        "password": self.password,
                        "password_confirm": self.password,
                    },
                    content_type="application/json",
                    HTTP_X_CSRFTOKEN=token,
                )

                return response.status_code, response.json()

            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:

            first = executor.submit(register, "race_professor1")
            second = executor.submit(register, "race_professor2")

            results = [
                first.result(timeout=30),
                second.result(timeout=30),
            ]

        statuses = sorted(status for status, _ in results)

        self.assertEqual(statuses, [201, 400])

        failed = next(
            data for status, data in results if status == 400
        )

        self.assertEqual(
            failed["code"],
            "INVALID_INVITE_CODE",
        )

        self.assertEqual(
            User.objects.filter(
                role=User.Role.PROFESSOR
            ).count(),
            1,
        )

        self.invite.refresh_from_db()

        self.assertIsNotNone(self.invite.used_by_id)
        self.assertIsNotNone(self.invite.used_at)