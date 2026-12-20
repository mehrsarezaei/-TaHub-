from rest_framework.throttling import SimpleRateThrottle


class ProfessorRegistrationThrottle(SimpleRateThrottle):

    scope = "professor_registration"

    rate = "20/min"

    def get_cache_key(self, request, view):

        return self.cache_format % {
            "scope": self.scope,
            "ident": request.META.get(
                "REMOTE_ADDR",
                "unknown",
            ),
        }