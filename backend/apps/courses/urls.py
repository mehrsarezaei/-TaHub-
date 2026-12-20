from django.urls import path

from .views import OfferingListCreateView


urlpatterns = [

    path(
        "offerings/",
        OfferingListCreateView.as_view(),
        name="offering-list-create",
    ),
]