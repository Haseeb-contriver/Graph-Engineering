"""Privacy-safe logging filter that redacts tokens, passwords, and sensitive wellness fields."""
import logging
import re
from typing import Any

SENSITIVE_KEYS = frozenset(
    {
        "password",
        "password_confirm",
        "current_password",
        "new_password",
        "token",
        "access",
        "refresh",
        "authorization",
        "secret",
        "journal_text",
        "notes",
        "mood",
        "stress",
        "energy",
        "sleep",
        "fatigue_level",
        "triggers",
        "email",
    }
)

BEARER_PATTERN = re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE)


def sanitize_mapping(data: dict[Any, Any]) -> dict[Any, Any]:
    """Return a shallow-sanitized dictionary with sensitive keys redacted."""
    sanitized: dict[Any, Any] = {}
    for key, val in data.items():
        if str(key).lower() in SENSITIVE_KEYS:
            sanitized[key] = "[REDACTED]"
        elif isinstance(val, dict):
            sanitized[key] = sanitize_mapping(val)
        else:
            sanitized[key] = val
    return sanitized


class PrivacySafeFilter(logging.Filter):
    """Strip sensitive values from log records before emission."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = BEARER_PATTERN.sub(r"\1[REDACTED]", record.msg)
        elif isinstance(record.msg, dict):
            record.msg = sanitize_mapping(record.msg)

        if isinstance(record.args, dict):
            record.args = sanitize_mapping(record.args)
        elif isinstance(record.args, tuple):
            record.args = tuple(
                BEARER_PATTERN.sub(r"\1[REDACTED]", arg) if isinstance(arg, str) else arg
                for arg in record.args
            )
        return True
