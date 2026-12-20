from django.urls import path

from .views import (
    OfferingListCreateView,
    PublicOfferingView,
    JoinOfferingView,
    MyOfferingsView,
    OfferingMembersView,
)


urlpatterns = [

    path(
        "offerings/",
        OfferingListCreateView.as_view(),
        name="offering-list-create",
    ),

    path(
        "offerings/<int:offering_id>/public-info/",
        PublicOfferingView.as_view(),
        name="offering-public-info",
    ),

    path(
        "offerings/<int:offering_id>/join/",
        JoinOfferingView.as_view(),
        name="offering-join",
    ),

    path(
        "my/offerings/",
        MyOfferingsView.as_view(),
        name="my-offerings",
    ),

    path(
        "offerings/<int:offering_id>/members/",
        OfferingMembersView.as_view(),
        name="offering-members",
    ),
]