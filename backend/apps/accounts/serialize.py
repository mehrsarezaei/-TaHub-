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
    