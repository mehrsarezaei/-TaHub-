from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.test import TestCase

from apps.accounts.models import User
from apps.academics.models import Major, Term, Course

from .models import CourseOffering, Membership
from django.test import Client

from django.core.cache import cache
from unittest.mock import patch

from .throttles import JoinOfferingThrottle


class CourseModelTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.major = Major.objects.create(
            name="Computer Engineering"
        )

        cls.term = Term.objects.create(
            code="4051",
            is_active=True,
        )

        cls.course = Course.objects.create(
            code="CS101",
            name="Algorithm Design",
        )

        cls.professor = User.objects.create_user(
            username="test_professor",
            password="Az!2026Testing",
            full_name="Test Professor",
            role=User.Role.PROFESSOR,
        )

        cls.student = User.objects.create_user(
            password="Az!2026Testing",
            full_name="Test Student",
            student_number="40312345678",
            major=cls.major,
            role=User.Role.STUDENT,
        )

        cls.offering = CourseOffering.objects.create(
            course=cls.course,
            term=cls.term,
            professor=cls.professor,
            join_code="AB3K79",
        )
    def setUp(self):

        key = f"throttle_join_offering_{self.student.pk}"

        cache.delete(key)

        self.addCleanup(cache.delete, key)

    def test_valid_term_code(self):

        term = Term(code="4052")
        term.full_clean()

    def test_invalid_term_code(self):

        for code in ["1405", "14051", "405", "0405", "ABCD"]:

            with self.subTest(code=code):

                with self.assertRaises(ValidationError):

                    Term(code=code).full_clean()

    def test_only_one_active_term(self):

        with self.assertRaises(IntegrityError):

            with transaction.atomic():

                Term.objects.create(
                    code="4052",
                    is_active=True,
                )

    def test_course_code_normalization(self):

        course = Course(
            code="cs102",
            name="Database",
        )

        course.full_clean()
        course.save()

        self.assertEqual(course.code, "CS102")

    def test_duplicate_offering(self):

        with self.assertRaises(IntegrityError):

            with transaction.atomic():

                CourseOffering.objects.create(
                    course=self.course,
                    term=self.term,
                    professor=self.professor,
                    join_code="CD4K89",
                )

    def test_invalid_offering_owner(self):

        offering = CourseOffering(
            course=self.course,
            term=self.term,
            professor=self.student,
        )

        with self.assertRaises(ValidationError):

            offering.full_clean()

    def test_invalid_join_code(self):

        self.offering.join_code = "AB101O"

        with self.assertRaises(ValidationError):

            self.offering.full_clean()

    def test_enrollment_open(self):

        self.assertTrue(
            self.offering.enrollment_open
        )

    def test_cancelled_offering_is_closed(self):

        self.offering.is_cancelled = True

        self.assertFalse(
            self.offering.enrollment_open
        )

    def test_archived_term_is_closed(self):

        self.term.is_active = False
        self.offering.term = self.term

        self.assertFalse(
            self.offering.enrollment_open
        )

    def test_create_membership(self):

        membership = Membership.objects.create(
            offering=self.offering,
            user=self.student,
            enrollment_source="join_code",
        )

        self.assertEqual(
            membership.status,
            Membership.Status.ACTIVE,
        )

    def test_duplicate_membership(self):

        Membership.objects.create(
            offering=self.offering,
            user=self.student,
            enrollment_source="join_code",
        )

        with self.assertRaises(IntegrityError):

            with transaction.atomic():

                Membership.objects.create(
                    offering=self.offering,
                    user=self.student,
                    enrollment_source="join_code",
                )

    def test_professor_cannot_have_membership(self):

        membership = Membership(
            offering=self.offering,
            user=self.professor,
            enrollment_source="join_code",
        )

        with self.assertRaises(ValidationError):

            membership.full_clean()
    def test_catalog_requires_login(self):

        for path in [
            "/api/v1/terms/",
            "/api/v1/courses/",
        ]:

            response = self.client.get(path)

            self.assertEqual(response.status_code, 401)

    def test_term_list_api(self):

        self.client.force_login(self.professor)

        response = self.client.get("/api/v1/terms/")

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["results"][0]["code"],
            "4051",
        )

    def test_course_search_api(self):

        self.client.force_login(self.professor)

        response = self.client.get(
            "/api/v1/courses/?query=CS101"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["count"],
            1,
        )

    def test_create_offering_api(self):

        course = Course.objects.create(
            code="CS102",
            name="Database",
        )

        client = Client(enforce_csrf_checks=True)

        client.force_login(self.professor)

        payload = {
            "course_id": course.pk,
            "term_id": self.term.pk,
        }

        response = client.post(
            "/api/v1/offerings/",
            payload,
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

        token = client.get(
            "/api/v1/auth/csrf/"
        ).json()["csrf_token"]

        response = client.post(
            "/api/v1/offerings/",
            payload,
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 201)

        data = response.json()

        self.assertEqual(len(data["join_code"]), 6)

        self.assertEqual(
            data["professor"]["id"],
            self.professor.pk,
        )

        self.assertTrue(
            CourseOffering.objects.filter(
                pk=data["id"],
                professor=self.professor,
                join_code=data["join_code"],
            ).exists()
        )

    def test_student_cannot_create_offering(self):

        self.client.force_login(self.student)

        response = self.client.post(
            "/api/v1/offerings/",
            {
                "course_id": self.course.pk,
                "term_id": self.term.pk,
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

    def test_duplicate_offering_api(self):

        self.client.force_login(self.professor)

        response = self.client.post(
            "/api/v1/offerings/",
            {
                "course_id": self.course.pk,
                "term_id": self.term.pk,
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 409)

        self.assertEqual(
            response.json()["code"],
            "DUPLICATE_OFFERING",
        )

    def test_create_offering_in_archived_term(self):

        archived = Term.objects.create(
            code="4042",
            is_active=False,
        )

        self.client.force_login(self.professor)

        response = self.client.post(
            "/api/v1/offerings/",
            {
                "course_id": self.course.pk,
                "term_id": archived.pk,
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            response.json()["code"],
            "INVALID_TERM",
        )

    def test_admin_creates_offering_for_professor(self):

        admin = User.objects.create_superuser(
            username="test_admin",
            password="Az!2026Testing",
            full_name="Test Admin",
        )

        course = Course.objects.create(
            code="CS103",
            name="Networks",
        )

        self.client.force_login(admin)

        response = self.client.post(
            "/api/v1/offerings/",
            {
                "course_id": course.pk,
                "term_id": self.term.pk,
                "professor_id": self.professor.pk,
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertEqual(
            response.json()["professor"]["id"],
            self.professor.pk,
        )

    def test_professor_cannot_choose_other_owner(self):

        self.client.force_login(self.professor)

        response = self.client.post(
            "/api/v1/offerings/",
            {
                "course_id": self.course.pk,
                "term_id": self.term.pk,
                "professor_id": self.student.pk,
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)
    def post_join(self, code="AB3K79"):

        return self.client.post(
            f"/api/v1/offerings/{self.offering.pk}/join/",
            {"join_code": code},
            content_type="application/json",
        )

    def test_public_offering_information(self):

        response = self.client.get(
            f"/api/v1/offerings/{self.offering.pk}/public-info/"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertNotIn("join_code", data)
        self.assertNotIn("telegram_link", data)
        self.assertNotIn("members", data)

    def test_offering_list_requires_login(self):

        response = self.client.get(
            "/api/v1/offerings/"
        )

        self.assertEqual(response.status_code, 401)

    def test_offering_list_flags(self):

        self.client.force_login(self.student)

        response = self.client.get(
            "/api/v1/offerings/"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()["results"][0]

        self.assertFalse(data["owner"])
        self.assertFalse(data["joined"])

        self.assertNotIn("join_code", data)

    def test_successful_join_api(self):

        self.client.force_login(self.student)

        response = self.post_join()

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            Membership.objects.filter(
                offering=self.offering,
                user=self.student,
                status="active",
                enrollment_source="join_code",
            ).exists()
        )

    def test_invalid_join_code_api(self):

        self.client.force_login(self.student)

        response = self.post_join("XY3K89")

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            response.json()["code"],
            "INVALID_JOIN_CODE",
        )

        self.assertEqual(
            Membership.objects.count(), 0
        )

    def test_duplicate_join_api(self):

        self.client.force_login(self.student)

        self.assertEqual(
            self.post_join().status_code, 201
        )

        response = self.post_join()

        self.assertEqual(response.status_code, 409)

        self.assertEqual(
            response.json()["code"],
            "ALREADY_JOINED",
        )

        self.assertEqual(
            Membership.objects.count(), 1
        )

    def test_dropped_student_can_rejoin(self):

        membership = Membership.objects.create(
            offering=self.offering,
            user=self.student,
            status="dropped",
            enrollment_source="class_list",
        )

        self.client.force_login(self.student)

        response = self.post_join()

        self.assertEqual(response.status_code, 201)

        membership.refresh_from_db()

        self.assertEqual(
            membership.status, "active"
        )

        self.assertEqual(
            membership.enrollment_source,
            "class_list",
        )

        self.assertEqual(
            Membership.objects.count(), 1
        )

    def test_removed_student_cannot_rejoin(self):

        Membership.objects.create(
            offering=self.offering,
            user=self.student,
            status="removed",
            enrollment_source="join_code",
        )

        self.client.force_login(self.student)

        response = self.post_join()

        self.assertEqual(response.status_code, 403)

        self.assertEqual(
            response.json()["code"],
            "MEMBERSHIP_REMOVED",
        )

    def test_closed_enrollment(self):

        self.offering.join_code = None

        self.offering.save(
            update_fields=["join_code"]
        )

        self.client.force_login(self.student)

        response = self.post_join()

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            response.json()["code"],
            "ENROLLMENT_CLOSED",
        )

    def test_join_archived_term(self):

        self.term.is_active = False

        self.term.save(
            update_fields=["is_active"]
        )

        self.client.force_login(self.student)

        response = self.post_join()

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            Membership.objects.count(), 0
        )

    def test_join_cancelled_offering(self):

        self.offering.is_cancelled = True

        self.offering.save(
            update_fields=["is_cancelled"]
        )

        self.client.force_login(self.student)

        response = self.post_join()

        self.assertEqual(response.status_code, 400)

    def test_professor_cannot_join(self):

        self.client.force_login(self.professor)

        response = self.post_join()

        self.assertEqual(response.status_code, 403)

    def test_join_requires_csrf(self):

        client = Client(enforce_csrf_checks=True)

        client.force_login(self.student)

        response = client.post(
            f"/api/v1/offerings/{self.offering.pk}/join/",
            {"join_code": "AB3K79"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

        self.assertEqual(
            Membership.objects.count(), 0
        )

    def test_member_list_permissions(self):

        path = (
            f"/api/v1/offerings/"
            f"{self.offering.pk}/members/"
        )

        self.client.force_login(self.student)

        self.assertEqual(
            self.client.get(path).status_code,
            403,
        )

        self.post_join()

        self.assertEqual(
            self.client.get(path).status_code,
            403,
        )

        other = User.objects.create_user(
            username="another_professor",
            password="Az!2026Testing",
            full_name="Another Professor",
            role=User.Role.PROFESSOR,
        )

        self.client.force_login(other)

        self.assertEqual(
            self.client.get(path).status_code,
            403,
        )

        self.client.force_login(self.professor)

        response = self.client.get(path)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["count"], 1
        )

        self.assertEqual(
            response.json()["results"][0]["user_id"],
            self.student.pk,
        )

    def test_my_offerings_after_join(self):

        self.client.force_login(self.student)

        response = self.client.get(
            "/api/v1/my/offerings/"
        )

        self.assertEqual(
            response.json()["count"], 0
        )

        self.post_join()

        response = self.client.get(
            "/api/v1/my/offerings/"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["count"], 1
        )

        data = response.json()["results"][0]

        self.assertTrue(data["joined"])

        self.assertNotIn("join_code", data)

    def test_professor_my_offerings(self):

        self.client.force_login(self.professor)

        response = self.client.get(
            "/api/v1/my/offerings/"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()["results"][0]

        self.assertTrue(data["owner"])

        self.assertEqual(
            data["join_code"], "AB3K79"
        )

        self.assertEqual(
            data["student_count"], 0
        )
    def test_join_rate_limit(self):

        self.client.force_login(self.student)

        for _ in range(10):
            response = self.post_join("XY3K89")

            self.assertEqual(response.status_code, 400)

        response = self.post_join()

        self.assertEqual(response.status_code, 429)

        self.assertEqual(
            response.json()["code"],
            "RATE_LIMITED",
        )

        self.assertIn("Retry-After", response)

        self.assertEqual(Membership.objects.count(), 0)

    def test_join_rate_limit_is_per_student(self):

        self.client.force_login(self.student)

        for _ in range(10):
            self.assertEqual(
                self.post_join("XY3K89").status_code,
                400,
            )

        self.assertEqual(
            self.post_join().status_code,
            429,
        )

        other_student = User.objects.create_user(
            password="Az!2026Testing",
            full_name="Another Student",
            student_number="40312345679",
            major=self.major,
            role=User.Role.STUDENT,
        )

        key = f"throttle_join_offering_{other_student.pk}"

        cache.delete(key)
        self.addCleanup(cache.delete, key)

        self.client.force_login(other_student)

        response = self.post_join()

        self.assertEqual(response.status_code, 201)

    def test_join_rate_limit_expires(self):

        self.client.force_login(self.student)

        with patch.object(
            JoinOfferingThrottle,
            "timer",
            return_value=1000.0,
        ) as timer:

            for _ in range(10):

                self.assertEqual(
                    self.post_join("XY3K89").status_code,
                    400,
                )

            self.assertEqual(
                self.post_join().status_code,
                429,
            )

            timer.return_value = 1061.0

            self.assertEqual(
                self.post_join().status_code,
                201,
            )
        