from rest_framework.response import Response

from drf_spectacular.utils import (
    extend_schema,
    OpenApiParameter,
)

from common.session_api import (
    SessionAPIView,
    api_error,
)

from apps.accounts.serialize import ErrorSerializer

from .serialize import (
    CreateOfferingSerializer,
    CreatedOfferingSerializer,
)

from .service import create_offering


class OfferingListCreateView(SessionAPIView):

    @extend_schema(
        tags=["Courses"],
        parameters=[
            OpenApiParameter(
                name="X-CSRFToken",
                type=str,
                location=OpenApiParameter.HEADER,
                required=True,
            ),
        ],
        request=CreateOfferingSerializer,
        responses={
            201: CreatedOfferingSerializer,
            400: ErrorSerializer,
            401: ErrorSerializer,
            403: ErrorSerializer,
            409: ErrorSerializer,
            503: ErrorSerializer,
        },
    )
    def post(self, request):

        serializer = CreateOfferingSerializer(
            data=request.data,
        )

        if not serializer.is_valid():

            return api_error(
                "INVALID_INPUT",
                "ورودی معتبر نیست.",
                field=next(iter(serializer.errors)),
            )

        offering = create_offering(
            actor=request.user,
            **serializer.validated_data,
        )

        return Response(
            CreatedOfferingSerializer(offering).data,
            status=201,
        )