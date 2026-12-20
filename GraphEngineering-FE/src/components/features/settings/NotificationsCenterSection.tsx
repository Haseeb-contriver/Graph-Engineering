"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FieldLabel,
  Select,
  Spinner,
} from "@/components/ui";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
  useUpdateNotificationReadState,
} from "@/hooks/useNotifications";
import { getErrorMessage } from "@/lib/api";
import { formatCategoryLabel, formatDisplayDateTime } from "@/lib/utils";
import type { NotificationType } from "@/types";

const NOTIFICATION_TYPES: readonly NotificationType[] = [
  "care_circle_invite",
  "care_circle_accepted",
  "care_circle_declined",
  "care_circle_revoked",
  "goal_milestone",
  "wellness_reminder",
  "system",
] as const;

export function NotificationsCenterSection() {
  const [readFilter, setReadFilter] = useState<"all" | "unread" | "read">(
    "all"
  );
  const [typeFilter, setTypeFilter] = useState<NotificationType | "">("");

  const notificationsQuery = useNotifications({
    is_read: readFilter === "all" ? undefined : readFilter === "read",
    notification_type: typeFilter || undefined,
    page_size: 20,
  });
  const unreadCountQuery = useUnreadNotificationCount();
  const markReadMutation = useMarkNotificationRead();
  const updateStateMutation = useUpdateNotificationReadState();
  const markAllMutation = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data?.results ?? [];
  const unreadCount = unreadCountQuery.data?.unread_count ?? 0;

  return (
    <Card id="notifications">
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            Notification Center
            {unreadCount > 0 ? (
              <Badge variant="teal">{unreadCount} unread</Badge>
            ) : null}
          </CardTitle>
          <CardDescription>
            Review Care Circle activity and personal wellness notifications.
          </CardDescription>
        </div>

        <Button
          size="sm"
          variant="secondary"
          disabled={unreadCount === 0 || markAllMutation.isPending}
          isLoading={markAllMutation.isPending}
          onClick={() => markAllMutation.mutate()}
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Mark all read
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="notif-read-filter">Status</FieldLabel>
            <Select
              id="notif-read-filter"
              value={readFilter}
              onChange={(e) =>
                setReadFilter(e.target.value as "all" | "unread" | "read")
              }
            >
              <option value="all">All notifications</option>
              <option value="unread">Unread only</option>
              <option value="read">Read only</option>
            </Select>
          </div>

          <div>
            <FieldLabel htmlFor="notif-type-filter">Type</FieldLabel>
            <Select
              id="notif-type-filter"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as NotificationType | "")
              }
            >
              <option value="">All types</option>
              {NOTIFICATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {formatCategoryLabel(type)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {notificationsQuery.isLoading ? (
          <Spinner label="Loading notifications..." />
        ) : notificationsQuery.isError ? (
          <Alert variant="error">
            {getErrorMessage(notificationsQuery.error)}
          </Alert>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications match these filters"
            description="You're all caught up."
          />
        ) : (
          <ul className="space-y-2.5">
            {notifications.map((note) => (
              <li
                key={note.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#14221e]">
                      {note.title}
                    </span>
                    <Badge variant={note.is_read ? "neutral" : "teal"}>
                      {note.is_read ? "Read" : "Unread"}
                    </Badge>
                    <Badge variant="slate">
                      {formatCategoryLabel(note.notification_type)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-[#4e615b]">{note.message}</p>
                  <p className="mt-1 text-xs text-[#73867f]">
                    {formatDisplayDateTime(note.created_at)}
                  </p>
                </div>

                {!note.is_read ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={markReadMutation.isPending}
                    onClick={() => markReadMutation.mutate(note.id)}
                  >
                    Mark read
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={updateStateMutation.isPending}
                    onClick={() =>
                      updateStateMutation.mutate({
                        id: note.id,
                        is_read: false,
                      })
                    }
                  >
                    Mark unread
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
