from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache

from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import (
    NotAuthenticated,
    PermissionDenied,
    ParseError,
    UnsupportedMediaType,
)
from rest_framework.parsers import JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import Throttled

class APIProblem(Exception):

    def __init__(self, code, message, status=400, field=None):

        super().__init__(message)

        self.code = code
        self.message = message
        self.status = status
        self.field = field


def api_error(code, message, status=400, field=None):

    return Response(
        {
            "code": code,
            "message": message,
            "field": field,
        },
        status=status,
    )


@method_decorator(never_cache, name="dispatch")
class SessionAPIView(APIView):

    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]
    renderer_classes = [JSONRenderer]
    parser_classes = [JSONParser]

    def handle_exception(self, exc):
        if isinstance(exc, Throttled):

            response = api_error(
                "RATE_LIMITED",
                "لطفاً کمی بعد دوباره تلاش کنید.",
                429,
            )

            if exc.wait is not None:
                response["Retry-After"] = str(exc.wait)

            return response

        if isinstance(exc, APIProblem):

            return api_error(
                exc.code,
                exc.message,
                exc.status,
                exc.field,
            )

        if isinstance(exc, NotAuthenticated):

            return api_error(
                "NOT_AUTHENTICATED",
                "ابتدا وارد حساب خود شوید.",
                401,
            )

        if isinstance(exc, PermissionDenied):

            if str(exc.detail).startswith("CSRF Failed:"):

                return api_error(
                    "CSRF_FAILED",
                    "توکن امنیتی معتبر نیست.",
                    403,
                )

            return api_error(
                "FORBIDDEN",
                "دسترسی مجاز نیست.",
                403,
            )

        if isinstance(
            exc, (ParseError, UnsupportedMediaType)
        ):

            return api_error(
                "INVALID_INPUT",
                "ورودی معتبر نیست.",
                400,
            )

        return super().handle_exception(exc)
    