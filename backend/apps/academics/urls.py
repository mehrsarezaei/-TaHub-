from django.urls import path

from .views import (
    MajorListView,
    TermListView,
    CourseListView,
)


urlpatterns = [

    path(
        "majors/",
        MajorListView.as_view(),
        name="major-list",
    ),

    path(
        "terms/",
        TermListView.as_view(),
        name="term-list",
    ),

    path(
        "courses/",
        CourseListView.as_view(),
        name="course-list",
    ),
]