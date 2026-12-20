from rest_framework import serializers

from apps.accounts.serialize import StrictIntegerField

from apps.academics.serialize import (
    CourseSerializer,
    TermSerializer,
)

from .models import CourseOffering

import re

from apps.accounts.serialize import StrictCharField

from .models import Membership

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

class JoinOfferingSerializer(serializers.Serializer):

    join_code = StrictCharField()

    def validate_join_code(self, value):

        if not value.isascii():

            raise serializers.ValidationError(
                "Invalid join code."
            )

        value = value.upper()

        if not re.fullmatch(
            r"[A-HJKMNP-Z2-9]{6}",
            value,
        ):

            raise serializers.ValidationError(
                "Invalid join code."
            )

        return value


class MembershipSerializer(serializers.ModelSerializer):

    class Meta:

        model = Membership

        fields = [
            "id",
            "offering_id",
            "status",
            "enrollment_source",
            "joined_at",
        ]


class PublicOfferingSerializer(OfferingSerializer):

    class Meta(OfferingSerializer.Meta):

        fields = [
            "id",
            "course",
            "term",
            "professor",
            "enrollment_open",
        ]


class OfferingListSerializer(OfferingSerializer):

    owner = serializers.SerializerMethodField()

    joined = serializers.BooleanField(
        read_only=True
    )

    def get_owner(self, obj) -> bool :

        user = self.context["request"].user

        return obj.professor_id == user.pk

    class Meta(OfferingSerializer.Meta):

        fields = (
            OfferingSerializer.Meta.fields
            + ["owner", "joined"]
        )


class ManagedOfferingSerializer(OfferingListSerializer):

    student_count = serializers.IntegerField(
        read_only=True
    )

    class Meta(OfferingListSerializer.Meta):

        fields = (
            OfferingListSerializer.Meta.fields
            + ["join_code", "student_count"]
        )


class OfferingPageSerializer(serializers.Serializer):

    count = serializers.IntegerField()

    next = serializers.CharField(allow_null=True)

    previous = serializers.CharField(allow_null=True)

    results = OfferingListSerializer(many=True)


class ManagedOfferingPageSerializer(OfferingPageSerializer):

    results = ManagedOfferingSerializer(many=True)


class MemberSerializer(serializers.ModelSerializer):

    full_name = serializers.CharField(
        source="user.full_name"
    )

    student_number = serializers.CharField(
        source="user.student_number",
        allow_null=True,
    )

    is_active = serializers.BooleanField(
        source="user.is_active"
    )

    class Meta:

        model = Membership

        fields = [
            "id",
            "user_id",
            "full_name",
            "student_number",
            "is_active",
            "status",
            "enrollment_source",
            "joined_at",
        ]


class MemberPageSerializer(serializers.Serializer):

    count = serializers.IntegerField()

    next = serializers.CharField(allow_null=True)

    previous = serializers.CharField(allow_null=True)

    results = MemberSerializer(many=True)

class MyOfferingSchemaSerializer(OfferingListSerializer):

    join_code = serializers.CharField(
        allow_null=True,
        required=False,
    )

    student_count = serializers.IntegerField(
        required=False,
    )

    class Meta(OfferingListSerializer.Meta):

        fields = (
            OfferingListSerializer.Meta.fields
            + ["join_code", "student_count"]
        )


class MyOfferingPageSerializer(OfferingPageSerializer):

    results = MyOfferingSchemaSerializer(many=True)