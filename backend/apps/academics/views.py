from urllib.parse import urlencode

from django.core.paginator import Paginator, EmptyPage

from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from drf_spectacular.utils import (
    extend_schema,
    OpenApiParameter,
)

from .models import Major
from .serialize import MajorListSerializer , MajorPageSerializer

from apps.accounts.serialize import ErrorSerializer


class MajorListView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]

    @extend_schema(
        tags=["Academics"],
        parameters=[
            OpenApiParameter(name="query", type=str),
            OpenApiParameter(name="page", type=int),
        ],
        responses={
            200: MajorPageSerializer,
            400: ErrorSerializer,
            404: ErrorSerializer,
        },
    )
    def get(self, request):

        query = request.query_params.get("query", "").strip()
        page_value = request.query_params.get("page", "1")

        try:
            if not page_value.isascii() or not page_value.isdigit():
                raise ValueError

            page_number = int(page_value)

            if page_number < 1 or "\x00" in query:
                raise ValueError

        except ValueError:

            return Response(
                {
                    "code": "INVALID_INPUT",
                    "message": "ورودی معتبر نیست.",
                    "field": None,
                },
                status=400,
            )

        majors = Major.objects.all()

        if query:
            majors = majors.filter(name__icontains=query)

        majors = majors.order_by("name", "id")

        paginator = Paginator(majors, 20)

        try:
            page = paginator.page(page_number)

        except EmptyPage:

            return Response(
                {
                    "code": "NOT_FOUND",
                    "message": "صفحه موردنظر پیدا نشد.",
                    "field": None,
                },
                status=404,
            )

        def page_url(number):

            params = {
                "query": query,
                "page": number,
            }

            return f"{request.path}?{urlencode(params)}"

        return Response({
            "count": paginator.count,

            "next": (
                page_url(page.next_page_number())
                if page.has_next()
                else None
            ),

            "previous": (
                page_url(page.previous_page_number())
                if page.has_previous()
                else None
            ),

            "results": MajorListSerializer(
                page.object_list,
                many=True,
            ).data,
        })