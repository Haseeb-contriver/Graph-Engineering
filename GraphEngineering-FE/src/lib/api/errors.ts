export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    data: unknown = null,
    fieldErrors: Record<string, string[]> = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.fieldErrors = fieldErrors;
  }
}

function collectErrors(
  value: unknown,
  prefix: string,
  fieldErrors: Record<string, string[]>,
  messages: string[]
): void {
  if (typeof value === "string") {
    const key = prefix || "non_field_errors";
    fieldErrors[key] = [...(fieldErrors[key] ?? []), value];
    messages.push(prefix ? `${prefix}: ${value}` : value);
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectErrors(item, prefix, fieldErrors, messages));
    return;
  }

  if (value && typeof value === "object") {
    Object.entries(value as Record<string, unknown>).forEach(([key, child]) => {
      if (key === "detail" && typeof child === "string") {
        messages.push(child);
        return;
      }
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      collectErrors(child, nextPrefix, fieldErrors, messages);
    });
  }
}

export function parseApiError(status: number, data: unknown): ApiError {
  const fieldErrors: Record<string, string[]> = {};
  const messages: string[] = [];

  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail?: unknown }).detail;
    if (typeof detail === "string" && detail.trim()) {
      return new ApiError(detail, status, data, fieldErrors);
    }
  }

  collectErrors(data, "", fieldErrors, messages);
  const message =
    messages[0] || `Request failed with status ${status}.`;

  return new ApiError(message, status, data, fieldErrors);
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
