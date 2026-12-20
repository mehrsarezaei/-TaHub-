from django.http import JsonResponse
from django.views.csrf import csrf_failure


def csrf_failure_view(request, reason=""):

    if request.path.startswith("/api/v1/"):

        return JsonResponse(
            {
                "code": "CSRF_FAILED",
                "message": "توکن امنیتی معتبر نیست.",
                "field": None,
            },
            status=403,
        )

    return csrf_failure(request, reason=reason)