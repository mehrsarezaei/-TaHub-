from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.test import TestCase

from apps.accounts.models import User
from apps.academics.models import Major, Term, Course

from .models import CourseOffering, Membership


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