from rest_framework import serializers


class MajorListSerializer(serializers.Serializer):

    id = serializers.IntegerField()
    name = serializers.CharField()


class MajorPageSerializer(serializers.Serializer):

    count = serializers.IntegerField()

    next = serializers.CharField(allow_null=True)
    previous = serializers.CharField(allow_null=True)

    results = MajorListSerializer(many=True)