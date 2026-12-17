from django.conf import settings
from django.contrib import admin
from django.urls import path

from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)

from common.api_docs import contract_schema


urlpatterns = [
    path("admin/", admin.site.urls),
]


if settings.DEBUG:
    urlpatterns += [
        path(
            "api/contract/schema/",
            contract_schema,
            name="contract-schema",
        ),
        path(
            "api/contract/",
            SpectacularSwaggerView.as_view(
                url_name="contract-schema",
            ),
            name="contract-swagger",
        ),
        path(
            "api/schema/",
            SpectacularAPIView.as_view(),
            name="api-schema",
        ),
        path(
            "api/docs/",
            SpectacularSwaggerView.as_view(
                url_name="api-schema",
            ),
            name="api-swagger",
        ),
    ]