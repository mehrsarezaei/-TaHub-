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