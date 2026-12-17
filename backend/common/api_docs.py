from django.conf import settings
from django.http import FileResponse, Http404
from django.views.decorators.http import require_safe


@require_safe
def contract_schema(request):
    try:
        schema_file = settings.OPENAPI_CONTRACT_PATH.open("rb")
    except FileNotFoundError as exc:
        raise Http404("OpenAPI contract file not found.") from exc

    return FileResponse(
        schema_file,
        content_type="application/yaml",
    )