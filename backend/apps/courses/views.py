from rest_framework.response import Response
from .throttles import JoinOfferingThrottle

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
from django.core.paginator import Paginator, EmptyPage
from django.db.models import Count, Exists, OuterRef, Q
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache

from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.views import APIView

from common.session_api import APIProblem

from apps.accounts.models import User

from .models import CourseOffering, Membership

from .service import join_offering

from .serialize import (
    JoinOfferingSerializer,
    MembershipSerializer,
    PublicOfferingSerializer,
    OfferingListSerializer,
    ManagedOfferingSerializer,
    OfferingPageSerializer,
    ManagedOfferingPageSerializer,
    MemberSerializer,
    MemberPageSerializer,
)
from .serialize import MyOfferingPageSerializer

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
    @extend_schema(
        tags=["Courses"],
        parameters=[
            OpenApiParameter(name="term", type=str),
            OpenApiParameter(name="mine", type=bool),
            OpenApiParameter(name="query", type=str),
            OpenApiParameter(name="page", type=int),
        ],
        responses={
            200: OfferingPageSerializer,
            400: ErrorSerializer,
            401: ErrorSerializer,
            403: ErrorSerializer,
            404: ErrorSerializer,
        },
    )
    def get(self, request):

        queryset = offering_queryset(request.user)

        mine = request.query_params.get(
            "mine", "false"
        ).lower()

        if mine not in (
            "true", "false", "1", "0"
        ):

            raise APIProblem(
                "INVALID_INPUT",
                "ورودی معتبر نیست.",
                field="mine",
            )

        if mine in ("true", "1"):

            queryset = my_offerings(
                queryset,
                request.user,
            )

        queryset = filter_offerings(
            request, queryset
        )

        return paginate(
            request,
            queryset,
            OfferingListSerializer,
        )
def paginate(request, queryset, serializer_class):

    page_value = request.query_params.get(
        "page", "1"
    )

    try:

        if (
            not page_value.isascii()
            or not page_value.isdigit()
        ):

            raise ValueError

        page_number = int(page_value)

        if page_number < 1:

            raise ValueError

    except ValueError:

        raise APIProblem(
            "INVALID_INPUT",
            "شماره صفحه معتبر نیست.",
        )

    paginator = Paginator(queryset, 20)

    try:

        page = paginator.page(page_number)

    except EmptyPage:

        raise APIProblem(
            "NOT_FOUND",
            "صفحه پیدا نشد.",
            404,
        )

    def page_url(number):

        params = request.query_params.copy()
        params["page"] = number

        return (
            f"{request.path}?{params.urlencode()}"
        )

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

        "results": serializer_class(
            page.object_list,
            many=True,
            context={"request": request},
        ).data,
    })


def offering_queryset(user):

    memberships = Membership.objects.filter(
        offering_id=OuterRef("pk"),
        user=user,
        status=Membership.Status.ACTIVE,
    )

    return CourseOffering.objects.select_related(
        "course",
        "term",
        "professor",
    ).annotate(
        joined=Exists(memberships)
    )


def my_offerings(queryset, user):

    if user.role == User.Role.PROFESSOR:

        return queryset.filter(
            professor=user
        )

    if user.role == User.Role.STUDENT:

        return queryset.filter(
            joined=True
        )

    raise APIProblem(
        "FORBIDDEN",
        "دسترسی مجاز نیست.",
        403,
    )


def filter_offerings(request, queryset):

    term = request.query_params.get("term")

    if term not in (None, "", "all"):

        try:

            if (
                not term.isascii()
                or not term.isdigit()
            ):

                raise ValueError

            term_id = int(term)

            if term_id < 1:

                raise ValueError

        except ValueError:

            raise APIProblem(
                "INVALID_TERM",
                "شناسه ترم معتبر نیست.",
                field="term",
            )

        queryset = queryset.filter(
            term_id=term_id
        )

    query = request.query_params.get(
        "query", ""
    ).strip()

    if "\x00" in query:

        raise APIProblem(
            "INVALID_INPUT",
            "ورودی معتبر نیست.",
        )

    if query:

        queryset = queryset.filter(
            Q(course__name__icontains=query)
            | Q(course__code__icontains=query)
            | Q(professor__full_name__icontains=query)
        )

    return queryset.order_by(
        "-created_at", "-id"
    )

@method_decorator(never_cache, name="dispatch")
class PublicOfferingView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]

    @extend_schema(
        tags=["Courses"],
        responses={
            200: PublicOfferingSerializer,
            404: ErrorSerializer,
        },
    )
    def get(self, request, offering_id):

        offering = CourseOffering.objects.select_related(
            "course",
            "term",
            "professor",
        ).filter(
            pk=offering_id
        ).first()

        if offering is None:

            return api_error(
                "NOT_FOUND",
                "ارائه پیدا نشد.",
                404,
            )

        return Response(
            PublicOfferingSerializer(offering).data
        )


class JoinOfferingView(SessionAPIView):

    throttle_classes = [JoinOfferingThrottle]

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
        request=JoinOfferingSerializer,
        responses={
            201: MembershipSerializer,
            400: ErrorSerializer,
            401: ErrorSerializer,
            403: ErrorSerializer,
            404: ErrorSerializer,
            409: ErrorSerializer,
            429: ErrorSerializer,
        },
    )
    def post(self, request, offering_id):

        if request.user.role != User.Role.STUDENT:

            return api_error(
                "FORBIDDEN",
                "فقط دانشجو می‌تواند عضو شود.",
                403,
            )

        serializer = JoinOfferingSerializer(
            data=request.data
        )

        if not serializer.is_valid():

            return api_error(
                "INVALID_JOIN_CODE",
                "کد ورود معتبر نیست.",
                400,
                "join_code",
            )

        membership = join_offering(
            actor=request.user,
            offering_id=offering_id,
            **serializer.validated_data,
        )

        return Response(
            MembershipSerializer(membership).data,
            status=201,
        )


class MyOfferingsView(SessionAPIView):

    @extend_schema(
        tags=["Courses"],
        parameters=[
            OpenApiParameter(name="term", type=str),
            OpenApiParameter(name="query", type=str),
            OpenApiParameter(name="page", type=int),
        ],
        responses={
            200: MyOfferingPageSerializer,
            400: ErrorSerializer,
            401: ErrorSerializer,
            403: ErrorSerializer,
            404: ErrorSerializer,
        },
    )
    def get(self, request):

        queryset = offering_queryset(request.user)

        queryset = my_offerings(
            queryset,
            request.user,
        )

        queryset = filter_offerings(
            request, queryset
        )

        serializer_class = OfferingListSerializer

        if request.user.role == User.Role.PROFESSOR:

            queryset = queryset.annotate(
                student_count=Count(
                    "memberships",
                    filter=Q(
                        memberships__status=(
                            Membership.Status.ACTIVE
                        )
                    ),
                )
            )

            serializer_class = ManagedOfferingSerializer

        return paginate(
            request,
            queryset,
            serializer_class,
        )
class OfferingMembersView(SessionAPIView):

    @extend_schema(
        tags=["Courses"],
        parameters=[
            OpenApiParameter(name="status", type=str),
            OpenApiParameter(name="page", type=int),
        ],
        responses={
            200: MemberPageSerializer,
            400: ErrorSerializer,
            401: ErrorSerializer,
            403: ErrorSerializer,
            404: ErrorSerializer,
        },
    )
    def get(self, request, offering_id):

        offering = CourseOffering.objects.filter(
            pk=offering_id
        ).first()

        if offering is None:

            return api_error(
                "NOT_FOUND",
                "ارائه پیدا نشد.",
                404,
            )

        user = request.user

        if not (
            user.role == User.Role.ADMIN
            or (
                user.role == User.Role.PROFESSOR
                and offering.professor_id == user.pk
            )
        ):

            return api_error(
                "FORBIDDEN",
                "دسترسی مجاز نیست.",
                403,
            )

        memberships = Membership.objects.filter(
            offering=offering
        ).select_related("user")

        status = request.query_params.get("status")

        if status not in (None, "", "all"):

            if status not in Membership.Status.values:

                return api_error(
                    "INVALID_INPUT",
                    "وضعیت عضویت معتبر نیست.",
                    400,
                    "status",
                )

            memberships = memberships.filter(
                status=status
            )

        memberships = memberships.order_by(
            "user__full_name", "id"
        )

        return paginate(
            request,
            memberships,
            MemberSerializer,
        )