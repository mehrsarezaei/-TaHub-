from rest_framework import serializers

from .models import User


class StrictCharField(serializers.CharField):

    def to_internal_value(self, data):

        if not isinstance(data, str):
            self.fail("invalid")

        return super().to_internal_value(data)


class LoginSerializer(serializers.Serializer):

    identifier = StrictCharField()

    password = StrictCharField(
        write_only=True,
        trim_whitespace=False,
    )


class MajorSummarySerializer(serializers.Serializer):

    id = serializers.IntegerField()
    name = serializers.CharField()


class UserSummarySerializer(serializers.Serializer):

    id = serializers.IntegerField()

    full_name = serializers.CharField()

    role = serializers.ChoiceField(
        choices=User.Role.choices,
    )

    student_number = serializers.CharField(
        allow_null=True,
    )

    username = serializers.CharField(
        allow_null=True,
    )

    major = MajorSummarySerializer(
        allow_null=True,
    )

    preferred_language = serializers.ChoiceField(
        choices=User.Language.choices,
    )


class ErrorSerializer(serializers.Serializer):

    code = serializers.CharField()
    message = serializers.CharField()

    field = serializers.CharField(
        allow_null=True,
    )
class StrictIntegerField(serializers.IntegerField):

    def to_internal_value(self, data):

        if type(data) is not int:
            self.fail("invalid")

        return super().to_internal_value(data)


class RegistrationSerializer(serializers.Serializer):

    full_name = StrictCharField(max_length=100)

    password = StrictCharField(
        min_length=8,
        max_length=64,
        trim_whitespace=False,
        write_only=True,
    )

    password_confirm = StrictCharField(
        min_length=8,
        max_length=64,
        trim_whitespace=False,
        write_only=True,
    )

    def validate(self, data):

        if data["password"] != data["password_confirm"]:

            raise serializers.ValidationError({
                "password_confirm": serializers.ErrorDetail(
                    "Passwords do not match.",
                    code="password_mismatch",
                ),
            })

        return data


class StudentRegistrationSerializer(RegistrationSerializer):

    student_number = StrictCharField(
        min_length=4,
        max_length=20,
        trim_whitespace=False,
    )

    major_id = StrictIntegerField(min_value=1)

class ProfessorRegistrationSerializer(RegistrationSerializer):

    invite_code = StrictCharField(
        min_length=10,
        max_length=10,
        write_only=True,
    )

    username = StrictCharField(
        min_length=3,
        max_length=50,
    )

    def validate_username(self, value):

        import re

        if not re.fullmatch(
            r"(?![0-9]+$)[A-Za-z0-9_.]+",
            value,
        ):
            raise serializers.ValidationError(
                "Invalid username."
            )

        return value