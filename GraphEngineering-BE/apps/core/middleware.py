"""Minimal privacy-safe HTTP request logging middleware."""
import logging
import time

logger = logging.getLogger("apps.requests")


class PrivacySafeRequestLogMiddleware:
    """Log HTTP method, path, status, latency, and user UUID without bodies or sensitive data."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start = time.monotonic()
        response = self.get_response(request)
        duration_ms = round((time.monotonic() - start) * 1000, 2)

        user = getattr(request, "user", None)
        user_ref = (
            str(user.id)
            if user is not None and getattr(user, "is_authenticated", False)
            else "anonymous"
        )
        logger.info(
            "http_request method=%s path=%s status=%s duration_ms=%s user_id=%s",
            request.method,
            request.path,
            response.status_code,
            duration_ms,
            user_ref,
        )
        return response
