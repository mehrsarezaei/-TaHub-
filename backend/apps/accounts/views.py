from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache

from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from drf_spectacular.utils import extend_schema, inline_serializer
from django.contrib.auth import login
from django.views.decorators.csrf import csrf_protect

from rest_framework.parsers import JSONParser
from rest_framework.exceptions import ParseError, UnsupportedMediaType

from drf_spectacular.utils import OpenApiParameter

from .backends import IdentifierBackend

from .serialize import (
    LoginSerializer,
    UserSummarySerializer,
    ErrorSerializer,
)

from django.contrib.auth import logout
from django.middleware.csrf import rotate_token

from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import NotAuthenticated, PermissionDenied

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.academics.models import Major

from .models import User, StudentNumberSettings
from .serialize import StudentRegistrationSerializer

from django.utils import timezone
from rest_framework.exceptions import Throttled

from .models import InviteCode
from .service import hash_invite_code
from .throttles import ProfessorRegistrationThrottle
from .serialize import ProfessorRegistrationSerializer

@method_decorator(never_cache, name="dispatch")
class CsrfView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]

    @extend_schema(
        tags=["Authentication"],
        responses={
            200: inline_serializer(
                name="CsrfResponse",
                fields={
                    "csrf_token": serializers.CharField(),
                },
            ),
        },
    )
    def get(self, request):

        return Response({
            "csrf_token": get_token(request),
        })
@method_decorator(never_cache, name="dispatch")
@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]
    parser_classes = [JSONParser]

    def handle_exception(self, exc):

        if isinstance(exc, (ParseError, UnsupportedMediaType)):

            return Response(
                {
                    "code": "INVALID_INPUT",
                    "message": "ورودی معتبر نیست.",
                    "field": None,
                },
                status=400,
            )

        return super().handle_exception(exc)

    @extend_schema(
        tags=["Authentication"],
        parameters=[
            OpenApiParameter(
                name="X-CSRFToken",
                type=str,
                location=OpenApiParameter.HEADER,
                required=True,
            ),
        ],
        request=LoginSerializer,
        responses={
            200: UserSummarySerializer,
            400: ErrorSerializer,
            403: ErrorSerializer,
        },
    )
    def post(self, request):

        serializer = LoginSerializer(
            data=request.data,
        )

        if not serializer.is_valid():

            field = next(iter(serializer.errors))
            error = serializer.errors[field][0]

            code = "INVALID_INPUT"

            if error.code in ("required", "blank"):
                code = "REQUIRED_FIELD"

            return Response(
                {
                    "code": code,
                    "message": "اطلاعات ورودی معتبر نیست.",
                    "field": (
                        field
                        if field in ("identifier", "password")
                        else None
                    ),
                },
                status=400,
            )

        identifier = serializer.validated_data["identifier"]
        password = serializer.validated_data["password"]

        backend = IdentifierBackend()

        user = backend.verify_credentials(
            identifier,
            password,
        )

        if user is None:

            return Response(
                {
                    "code": "INVALID_CREDENTIALS",
                    "message": "شناسه یا رمز عبور اشتباه است.",
                    "field": None,
                },
                status=400,
            )

        if not backend.user_can_authenticate(user):

            return Response(
                {
                    "code": "ACCOUNT_INACTIVE",
                    "message": "حساب کاربری غیرفعال است.",
                    "field": None,
                },
                status=403,
            )

        login(
            request._request,
            user,
            backend="apps.accounts.backends.IdentifierBackend",
        )

        return Response(
            UserSummarySerializer(user).data,
            status=200,
        )
@method_decorator(never_cache, name="dispatch")
class AccountSessionView(APIView):

    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    renderer_classes = [JSONRenderer]

    def handle_exception(self, exc):

        if isinstance(exc, NotAuthenticated):

            return Response(
                {
                    "code": "NOT_AUTHENTICATED",
                    "message": "ابتدا وارد حساب خود شوید.",
                    "field": None,
                },
                status=401,
            )

        if isinstance(exc, PermissionDenied):

            return Response(
                {
                    "code": "CSRF_FAILED",
                    "message": "توکن امنیتی معتبر نیست.",
                    "field": None,
                },
                status=403,
            )

        return super().handle_exception(exc)


class MeView(AccountSessionView):

    @extend_schema(
        tags=["Authentication"],
        responses={
            200: UserSummarySerializer,
            401: ErrorSerializer,
        },
    )
    def get(self, request):

        return Response(
            UserSummarySerializer(request.user).data,
            status=200,
        )


class LogoutView(AccountSessionView):

    @extend_schema(
        tags=["Authentication"],
        parameters=[
            OpenApiParameter(
                name="X-CSRFToken",
                type=str,
                location=OpenApiParameter.HEADER,
                required=True,
            ),
        ],
        request=None,
        responses={
            204: None,
            401: ErrorSerializer,
            403: ErrorSerializer,
        },
    )
    def post(self, request):

        logout(request._request)
        rotate_token(request._request)

        return Response(status=204)
def registration_error(code, field=None, status=400):

    message = (
        "کد دعوت معتبر نیست."
        if code == "INVALID_INVITE_CODE"
        else "اطلاعات ثبت‌نام معتبر نیست."
    )

    return Response(
        {
            "code": code,
            "message": message,
            "field": field,
        },
        status=status,
    )

    return Response(
        {
            "code": code,
            "message": message,
            "field": field,
        },
        status=status,
    )


@method_decorator(never_cache, name="dispatch")
@method_decorator(csrf_protect, name="dispatch")
class RegistrationView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]
    parser_classes = [JSONParser]

    def handle_exception(self, exc):

        if isinstance(exc, (ParseError, UnsupportedMediaType)):
            return registration_error("INVALID_INPUT")

        return super().handle_exception(exc)

    def validation_error(self, serializer):

        field = next(iter(serializer.errors))
        error = serializer.errors[field][0]

        if error.code in ("required", "blank"):
            return registration_error("REQUIRED_FIELD", field)

        mapping = {
            "full_name": "INVALID_FULL_NAME",
            "student_number": "INVALID_STUDENT_NUMBER",
            "major_id": "INVALID_MAJOR",
            "password": "INVALID_PASSWORD",
            "password_confirm": "PASSWORD_MISMATCH",
            "username": "INVALID_USERNAME",
            "invite_code": "INVALID_INVITE_CODE",
        }

        if field not in mapping:
            return registration_error("INVALID_INPUT")

        return registration_error(mapping[field], field)

    def start_session(self, request, user):

        login(
            request._request,
            user,
            backend="apps.accounts.backends.IdentifierBackend",
        )

        return Response(
            UserSummarySerializer(user).data,
            status=201,
        )


class StudentRegistrationView(RegistrationView):

    @extend_schema(
        tags=["Authentication"],
        parameters=[
            OpenApiParameter(
                name="X-CSRFToken",
                type=str,
                location=OpenApiParameter.HEADER,
                required=True,
            ),
        ],
        request=StudentRegistrationSerializer,
        responses={
            201: UserSummarySerializer,
            400: ErrorSerializer,
            403: ErrorSerializer,
            409: ErrorSerializer,
        },
    )
    def post(self, request):

        serializer = StudentRegistrationSerializer(
            data=request.data,
        )

        if not serializer.is_valid():
            return self.validation_error(serializer)

        data = serializer.validated_data
        number = data["student_number"]
        major_id = data["major_id"]

        try:
            StudentNumberSettings.get_current().validate_number(
                number,
            )

        except ValidationError:

            return registration_error(
                "INVALID_STUDENT_NUMBER",
                "student_number",
            )

        if User.objects.filter(student_number=number).exists():

            return registration_error(
                "STUDENT_NUMBER_ALREADY_EXISTS",
                "student_number",
                status=409,
            )

        try:
            with transaction.atomic():

                major = Major.objects.select_for_update().get(
                    pk=major_id,
                )

                user = User.objects.create_user(
                    role=User.Role.STUDENT,
                    full_name=data["full_name"],
                    student_number=number,
                    major=major,
                    password=data["password"],
                )

        except Major.DoesNotExist:

            return registration_error(
                "INVALID_MAJOR",
                "major_id",
            )

        except ValidationError as error:

            if User.objects.filter(
                student_number=number,
            ).exists():

                return registration_error(
                    "STUDENT_NUMBER_ALREADY_EXISTS",
                    "student_number",
                    status=409,
                )

            if hasattr(error, "error_dict"):

                field = next(iter(error.error_dict))

                mapping = {
                    "full_name": "INVALID_FULL_NAME",
                    "student_number": "INVALID_STUDENT_NUMBER",
                    "major": "INVALID_MAJOR",
                }

                return registration_error(
                    mapping.get(field, "INVALID_INPUT"),
                    "major_id" if field == "major" else (
                        field if field in mapping else None
                    ),
                )

            return registration_error(
                "INVALID_PASSWORD",
                "password",
            )

        except IntegrityError:

            if User.objects.filter(
                student_number=number,
            ).exists():

                return registration_error(
                    "STUDENT_NUMBER_ALREADY_EXISTS",
                    "student_number",
                    status=409,
                )

            raise

        return self.start_session(request, user)

    
class ProfessorRegistrationView(RegistrationView):

    throttle_classes = [ProfessorRegistrationThrottle]

    def handle_exception(self, exc):

        if isinstance(exc, Throttled):

            response = Response(
                {
                    "code": "RATE_LIMITED",
                    "message": "لطفاً کمی بعد دوباره تلاش کنید.",
                    "field": None,
                },
                status=429,
            )

            if exc.wait is not None:
                response["Retry-After"] = str(exc.wait)

            return response

        return super().handle_exception(exc)

    @extend_schema(
        tags=["Authentication"],
        parameters=[
            OpenApiParameter(
                name="X-CSRFToken",
                type=str,
                location=OpenApiParameter.HEADER,
                required=True,
            ),
        ],
        request=ProfessorRegistrationSerializer,
        responses={
            201: UserSummarySerializer,
            400: ErrorSerializer,
            403: ErrorSerializer,
            409: ErrorSerializer,
            429: ErrorSerializer,
        },
    )
    def post(self, request):

        serializer = ProfessorRegistrationSerializer(
            data=request.data,
        )

        if not serializer.is_valid():
            return self.validation_error(serializer)

        data = serializer.validated_data

        username = data["username"]
        code_hash = hash_invite_code(data["invite_code"])

        try:
            with transaction.atomic():

                invite = InviteCode.objects.select_for_update().get(
                    code_hash=code_hash,
                )

                if not invite.is_usable:

                    return registration_error(
                        "INVALID_INVITE_CODE",
                        "invite_code",
                    )

                if User.objects.filter(
                    username__iexact=username,
                ).exists():

                    return registration_error(
                        "USERNAME_ALREADY_EXISTS",
                        "username",
                        status=409,
                    )

                user = User.objects.create_user(
                    username=username,
                    role=User.Role.PROFESSOR,
                    full_name=data["full_name"],
                    password=data["password"],
                )

                invite.used_by = user
                invite.used_at = timezone.now()

                invite.save(
                    update_fields=["used_by", "used_at"],
                )

        except InviteCode.DoesNotExist:

            return registration_error(
                "INVALID_INVITE_CODE",
                "invite_code",
            )

        except ValidationError as error:

            if User.objects.filter(
                username__iexact=username,
            ).exists():

                return registration_error(
                    "USERNAME_ALREADY_EXISTS",
                    "username",
                    status=409,
                )

            if hasattr(error, "error_dict"):

                field = next(iter(error.error_dict))

                mapping = {
                    "username": "INVALID_USERNAME",
                    "full_name": "INVALID_FULL_NAME",
                }

                return registration_error(
                    mapping.get(field, "INVALID_INPUT"),
                    field if field in mapping else None,
                )

            return registration_error(
                "INVALID_PASSWORD",
                "password",
            )

        except IntegrityError:

            if User.objects.filter(
                username__iexact=username,
            ).exists():

                return registration_error(
                    "USERNAME_ALREADY_EXISTS",
                    "username",
                    status=409,
                )

            raise

        return self.start_session(request, user)