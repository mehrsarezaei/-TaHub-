from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.db import connections
from django.test import Client, TransactionTestCase

from apps.accounts.models import User, StudentNumberSettings
from apps.academics.models import Major, Course, Term

from .models import CourseOffering, Membership


class MembershipConcurrencyTests(TransactionTestCase):

    def setUp(self):

        StudentNumberSettings.objects.get_or_create(pk=1)

        self.major = Major.objects.create(
            name="Computer Engineering"
        )

        self.term = Term.objects.create(
            code="4051",
            is_active=True,
        )

        self.course = Course.objects.create(
            code="CS101",
            name="Algorithm Design",
        )

        self.professor = User.objects.create_user(
            username="race_professor",
            password="Az!2026Testing",
            full_name="Test Professor",
            role=User.Role.PROFESSOR,
        )

        self.student = User.objects.create_user(
            password="Az!2026Testing",
            full_name="Test Student",
            student_number="40312345678",
            major=self.major,
            role=User.Role.STUDENT,
        )

        self.offering = CourseOffering.objects.create(
            course=self.course,
            term=self.term,
            professor=self.professor,
            join_code="AB3K79",
        )

    def test_student_cannot_join_concurrently(self):

        barrier = Barrier(2)

        def join():

            try:
                client = Client(enforce_csrf_checks=True)

                client.force_login(self.student)

                token = client.get(
                    "/api/v1/auth/csrf/"
                ).json()["csrf_token"]

                barrier.wait(timeout=10)

                response = client.post(
                    f"/api/v1/offerings/{self.offering.pk}/join/",
                    {"join_code": "AB3K79"},
                    content_type="application/json",
                    HTTP_X_CSRFTOKEN=token,
                )

                return response.status_code, response.json()

            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:

            first = executor.submit(join)
            second = executor.submit(join)

            results = [
                first.result(timeout=30),
                second.result(timeout=30),
            ]

        statuses = sorted(status for status, _ in results)

        self.assertEqual(statuses, [201, 409])

        failed = next(
            data for status, data in results if status == 409
        )

        self.assertEqual(
            failed["code"],
            "ALREADY_JOINED",
        )

        self.assertEqual(
            Membership.objects.filter(
                offering=self.offering,
                user=self.student,
            ).count(),
            1,
        )

        self.assertEqual(
            Membership.objects.get(
                offering=self.offering,
                user=self.student,
            ).status,
            Membership.Status.ACTIVE,
        )