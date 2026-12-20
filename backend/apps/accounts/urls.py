from django.urls import path

from .views import (
    CsrfView,
    LoginView,
    LogoutView,
    MeView,
    StudentRegistrationView,
    ProfessorRegistrationView,
)


urlpatterns = [
    path("csrf/", CsrfView.as_view(), name="auth-csrf"),

    path("login/", LoginView.as_view(), name="auth-login"),

    path("logout/", LogoutView.as_view(), name="auth-logout"),

    path("me/", MeView.as_view(), name="auth-me"),

    path(
        "students/",
        StudentRegistrationView.as_view(),
        name="register-student",
    ),

    path(
        "professors/",
        ProfessorRegistrationView.as_view(),
        name="register-professor",
    ),
]