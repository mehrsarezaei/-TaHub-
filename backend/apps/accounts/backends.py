from asgiref.sync import sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend


class IdentifierBackend(ModelBackend):

    def verify_credentials(self, identifier, password):

        if not isinstance(identifier, str):
            return None

        if not isinstance(password, str):
            return None

        identifier = identifier.strip()

        if not identifier or not password:
            return None

        User = get_user_model()

        try:
            if identifier.isascii() and identifier.isdigit():

                user = User.objects.get(
                    student_number=identifier,
                    role=User.Role.STUDENT,
                )

            else:

                user = User.objects.get(
                    username__iexact=identifier,
                    role__in=[
                        User.Role.PROFESSOR,
                        User.Role.ADMIN,
                    ],
                )

        except User.DoesNotExist:
            User().set_password(password)
            return None

        if not user.check_password(password):
            return None

        return user

    def authenticate(
        self,
        request,
        username=None,
        password=None,
        **kwargs,
    ):

        identifier = kwargs.get("identifier", username)

        user = self.verify_credentials(
            identifier,
            password,
        )

        if user is not None and self.user_can_authenticate(user):
            return user

        return None

    async def aauthenticate(
        self,
        request,
        username=None,
        password=None,
        **kwargs,
    ):
        return await sync_to_async(self.authenticate)(
            request,
            username=username,
            password=password,
            **kwargs,
        )