import secrets

from django.db import IntegrityError, transaction

from apps.accounts.models import User
from apps.academics.models import Course, Term

from common.session_api import APIProblem

from .models import CourseOffering


JOIN_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def generate_join_code():

    return "".join(
        secrets.choice(JOIN_CODE_ALPHABET)
        for _ in range(6)
    )


@transaction.atomic
def create_offering(
    actor,
    course_id,
    term_id,
    professor_id=None,
):

    if not actor.is_active:

        raise APIProblem(
            "FORBIDDEN",
            "دسترسی مجاز نیست.",
            403,
        )

    if actor.role == User.Role.PROFESSOR:

        if (
            professor_id is not None
            and professor_id != actor.pk
        ):

            raise APIProblem(
                "FORBIDDEN",
                "دسترسی مجاز نیست.",
                403,
            )

        professor = actor

    elif actor.role == User.Role.ADMIN:

        professor = User.objects.filter(
            pk=professor_id,
            role=User.Role.PROFESSOR,
            is_active=True,
        ).first()

        if professor is None:

            raise APIProblem(
                "INVALID_PROFESSOR",
                "استاد معتبر نیست.",
                field="professor_id",
            )

    else:

        raise APIProblem(
            "FORBIDDEN",
            "فقط استاد یا ادمین مجاز است.",
            403,
        )

    term = Term.objects.select_for_update().filter(
        pk=term_id,
        is_active=True,
    ).first()

    if term is None:

        raise APIProblem(
            "INVALID_TERM",
            "فقط ترم جاری قابل انتخاب است.",
            field="term_id",
        )

    course = Course.objects.filter(
        pk=course_id
    ).first()

    if course is None:

        raise APIProblem(
            "INVALID_COURSE",
            "درس انتخاب‌شده معتبر نیست.",
            field="course_id",
        )

    offering_fields = {
        "course": course,
        "term": term,
        "professor": professor,
    }

    if CourseOffering.objects.filter(
        **offering_fields
    ).exists():

        raise APIProblem(
            "DUPLICATE_OFFERING",
            "این درس قبلاً ارائه شده است.",
            409,
        )

    for _ in range(10):

        code = generate_join_code()

        try:

            with transaction.atomic():

                return CourseOffering.objects.create(
                    **offering_fields,
                    join_code=code,
                )

        except IntegrityError:

            if CourseOffering.objects.filter(
                **offering_fields
            ).exists():

                raise APIProblem(
                    "DUPLICATE_OFFERING",
                    "این درس قبلاً ارائه شده است.",
                    409,
                )

            if CourseOffering.objects.filter(
                join_code=code
            ).exists():

                continue

            raise

    raise APIProblem(
        "JOIN_CODE_GENERATION_FAILED",
        "ساخت کد عضویت ممکن نبود.",
        503,
    )