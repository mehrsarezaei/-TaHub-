import secrets
import string

from datetime import timedelta

from django.core.exceptions import PermissionDenied
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .models import InviteCode, User


def hash_invite_code(code):

    return salted_hmac(
        "tahub.professor-invite.v1",
        code,
        algorithm="sha256",
    ).hexdigest()


def issue_professor_invite(admin, for_name=""):

    if (
        admin.pk is None
        or admin.role != User.Role.ADMIN
        or not admin.is_active
    ):
        raise PermissionDenied(
            "Only active admins can issue invitation codes."
        )

    for_name = for_name.strip()

    if len(for_name) > 100:
        raise ValueError("Invalid reminder name.")

    alphabet = string.ascii_uppercase + string.digits

    for _ in range(5):

        code = "".join(
            secrets.choice(alphabet)
            for _ in range(10)
        )

        code_hash = hash_invite_code(code)

        try:
            with transaction.atomic():

                invite = InviteCode.objects.create(
                    code_hash=code_hash,
                    code_suffix=code[-4:],
                    for_name=for_name,
                    created_by=admin,
                    expires_at=(
                        timezone.now() + timedelta(days=14)
                    ),
                )

            return code, invite

        except IntegrityError:

            if InviteCode.objects.filter(
                code_hash=code_hash,
            ).exists():
                continue

            raise

    raise RuntimeError("Could not generate a unique invitation.")