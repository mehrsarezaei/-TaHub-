from django.urls import path

from .views import MajorListView


urlpatterns = [
    path(
        "majors/",
        MajorListView.as_view(),
        name="major-list",
    ),
]