from rest_framework import serializers


class MajorListSerializer(serializers.Serializer):

    id = serializers.IntegerField()
    name = serializers.CharField()


class MajorPageSerializer(serializers.Serializer):

    count = serializers.IntegerField()

    next = serializers.CharField(allow_null=True)
    previous = serializers.CharField(allow_null=True)

    results = MajorListSerializer(many=True)

class TermSerializer(serializers.Serializer):

    id = serializers.IntegerField()

    code = serializers.CharField()

    is_active = serializers.BooleanField()


class CourseSerializer(serializers.Serializer):

    id = serializers.IntegerField()

    code = serializers.CharField()

    name = serializers.CharField()


class TermListSerializer(serializers.Serializer):

    results = TermSerializer(many=True)


class CoursePageSerializer(serializers.Serializer):

    count = serializers.IntegerField()

    next = serializers.CharField(allow_null=True)

    previous = serializers.CharField(allow_null=True)

    results = CourseSerializer(many=True)