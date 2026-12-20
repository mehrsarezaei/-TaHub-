from rest_framework import serializers

from apps.accounts.serialize import StrictIntegerField

from apps.academics.serialize import (
    CourseSerializer,
    TermSerializer,
)

from .models import CourseOffering


class ProfessorSummarySerializer(serializers.Serializer):

    id = serializers.IntegerField()

    full_name = serializers.CharField()


class CreateOfferingSerializer(serializers.Serializer):

    course_id = StrictIntegerField(min_value=1)

    term_id = StrictIntegerField(min_value=1)

    professor_id = StrictIntegerField(
        min_value=1,
        required=False,
    )


class OfferingSerializer(serializers.ModelSerializer):

    course = CourseSerializer()

    term = TermSerializer()

    professor = ProfessorSummarySerializer()

    enrollment_open = serializers.BooleanField(
        read_only=True,
    )

    class Meta:

        model = CourseOffering

        fields = [
            "id",
            "course",
            "term",
            "professor",
            "is_cancelled",
            "enrollment_open",
        ]


class CreatedOfferingSerializer(OfferingSerializer):

    class Meta(OfferingSerializer.Meta):

        fields = (
            OfferingSerializer.Meta.fields
            + ["join_code"]
        )