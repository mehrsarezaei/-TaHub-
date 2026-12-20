from rest_framework.throttling import SimpleRateThrottle

from apps.accounts.models import User


class JoinOfferingThrottle(SimpleRateThrottle):

    scope = "join_offering"

    rate = "10/min"

    def get_cache_key(self, request, view):

        if (
            not request.user.is_authenticated
            or request.user.role != User.Role.STUDENT
        ):
            return None

        return self.cache_format % {
            "scope": self.scope,
            "ident": request.user.pk,
        }