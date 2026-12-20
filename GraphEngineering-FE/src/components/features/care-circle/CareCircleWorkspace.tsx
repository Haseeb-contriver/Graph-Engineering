"use client";

import { ShieldAlert, Users } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/layout";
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
  Spinner,
} from "@/components/ui";
import {
  useAcceptInvitation,
  useCareCircleMemberships,
  useDeclineInvitation,
  useRevokeMembership,
  useUpdateCareCirclePermissions,
} from "@/hooks/useCareCircle";
import { getErrorMessage } from "@/lib/api";
import { formatCategoryLabel, formatDisplayDateTime } from "@/lib/utils";
import { CARE_CIRCLE_PERMISSION_META } from "@/lib/validators/care-circle";
import type {
  CareCircleMembership,
  CareCirclePermissionFlags,
  MembershipStatus,
} from "@/types";
import { InviteSupporterForm } from "./InviteSupporterForm";
import { SharedSummaryViewer } from "./SharedSummaryViewer";

function membershipStatusVariant(status: MembershipStatus) {
  switch (status) {
    case "active":
      return "emerald";
    case "pending":
      return "amber";
    case "declined":
      return "slate";
    case "revoked":
      return "rose";
  }
}

export function CareCircleWorkspace() {
  const membershipsQuery = useCareCircleMemberships();
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();
  const updatePermMutation = useUpdateCareCirclePermissions();
  const revokeMutation = useRevokeMembership();

  const [selectedSummaryId, setSelectedSummaryId] = useState<string | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const memberships = membershipsQuery.data?.results ?? [];
  const ownedMemberships = memberships.filter((m) => m.viewer_role === "owner");
  const supporterMemberships = memberships.filter(
    (m) => m.viewer_role === "supporter"
  );

  async function handleTogglePermission(
    membership: CareCircleMembership,
    key: keyof CareCirclePermissionFlags
  ) {
    setFeedback(null);
    const nextValue = !membership.permissions[key];
    try {
      await updatePermMutation.mutateAsync({
        id: membership.id,
        payload: { [key]: nextValue },
      });
      setFeedback({
        type: "success",
        message: "Sharing permission updated.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not update permissions."),
      });
    }
  }

  async function handleAction(
    action: () => Promise<unknown>,
    successMsg: string
  ) {
    setFeedback(null);
    try {
      await action();
      setFeedback({ type: "success", message: successMsg });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Care Circle action failed."),
      });
    }
  }

  return (
    <AppShell
      title="Care Circle"
      subtitle="Invite trusted supporters and enforce granular, revocable opt-in sharing permissions"
    >
      <div className="space-y-6">
        {feedback ? (
          <Alert variant={feedback.type}>{feedback.message}</Alert>
        ) : null}

        <InviteSupporterForm />

        {selectedSummaryId ? (
          <SharedSummaryViewer
            membershipId={selectedSummaryId}
            onClose={() => setSelectedSummaryId(null)}
          />
        ) : null}

        {membershipsQuery.isLoading ? (
          <Spinner label="Loading Care Circle memberships..." />
        ) : membershipsQuery.isError ? (
          <Alert variant="error">
            {getErrorMessage(membershipsQuery.error)}
          </Alert>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Owned Memberships */}
            <Card>
              <CardHeader>
                <CardTitle>My Care Circle (Supporters I Invited)</CardTitle>
                <CardDescription>
                  Manage granular 7-flag permissions or revoke access anytime.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {ownedMemberships.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No supporters invited yet"
                    description="Invite a trusted person above. Nothing is shared unless you explicitly turn a flag on."
                  />
                ) : (
                  ownedMemberships.map((membership) => {
                    const editable =
                      membership.status === "pending" ||
                      membership.status === "active";

                    return (
                      <div
                        key={membership.id}
                        className="space-y-3 rounded-xl border border-[#dfe7e3] bg-[#fafcfb] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#14221e]">
                              {membership.invited_email}
                            </p>
                            <p className="text-xs text-[#5a6d66]">
                              {membership.relationship_label ||
                                "Trusted Supporter"}{" "}
                              • Invited{" "}
                              {formatDisplayDateTime(membership.created_at)}
                            </p>
                          </div>
                          <Badge
                            variant={membershipStatusVariant(membership.status)}
                          >
                            {formatCategoryLabel(membership.status)}
                          </Badge>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                          {CARE_CIRCLE_PERMISSION_META.map((perm) => {
                            const checked = membership.permissions[perm.key];
                            return (
                              <label
                                key={perm.key}
                                className="flex items-center justify-between gap-2 rounded-md border border-[#e3ebe7] bg-white px-2.5 py-2 text-xs"
                              >
                                <span className="font-medium text-[#22352f]">
                                  {perm.label}
                                </span>
                                <input
                                  type="checkbox"
                                  aria-label={`${perm.label} for ${membership.invited_email}`}
                                  checked={checked}
                                  disabled={!editable || updatePermMutation.isPending}
                                  onChange={() =>
                                    handleTogglePermission(membership, perm.key)
                                  }
                                  className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                                />
                              </label>
                            );
                          })}
                        </div>

                        {editable ? (
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={revokeMutation.isPending}
                              onClick={() =>
                                handleAction(
                                  () =>
                                    revokeMutation.mutateAsync(membership.id),
                                  "Care Circle access revoked."
                                )
                              }
                            >
                              <ShieldAlert
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Revoke Access
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {/* Received Invitations / People I Support */}
            <Card>
              <CardHeader>
                <CardTitle>People I Support</CardTitle>
                <CardDescription>
                  Accept or decline invitations and view permitted shared
                  wellness summaries.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {supporterMemberships.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No Care Circle invitations received"
                    description="When someone invites you to their Care Circle, you can respond and view shared summaries here."
                  />
                ) : (
                  supporterMemberships.map((membership) => (
                    <div
                      key={membership.id}
                      className="space-y-3 rounded-xl border border-[#dfe7e3] bg-[#fafcfb] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#14221e]">
                            {membership.relationship_label ||
                              "Care Circle Invitation"}
                          </p>
                          <p className="text-xs text-[#5a6d66]">
                            Invited email: {membership.invited_email}
                          </p>
                        </div>
                        <Badge
                          variant={membershipStatusVariant(membership.status)}
                        >
                          {formatCategoryLabel(membership.status)}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {CARE_CIRCLE_PERMISSION_META.filter(
                          (perm) => membership.permissions[perm.key]
                        ).map((perm) => (
                          <Badge key={perm.key} variant="teal">
                            {perm.label}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {membership.status === "pending" ? (
                          <>
                            <Button
                              size="sm"
                              disabled={acceptMutation.isPending}
                              onClick={() =>
                                handleAction(
                                  () =>
                                    acceptMutation.mutateAsync(membership.id),
                                  "Care Circle invitation accepted."
                                )
                              }
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={declineMutation.isPending}
                              onClick={() =>
                                handleAction(
                                  () =>
                                    declineMutation.mutateAsync(membership.id),
                                  "Care Circle invitation declined."
                                )
                              }
                            >
                              Decline
                            </Button>
                          </>
                        ) : null}

                        {membership.status === "active" ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() =>
                                setSelectedSummaryId(membership.id)
                              }
                            >
                              View Shared Summary
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={revokeMutation.isPending}
                              onClick={() =>
                                handleAction(
                                  async () => {
                                    await revokeMutation.mutateAsync(
                                      membership.id
                                    );
                                    if (selectedSummaryId === membership.id) {
                                      setSelectedSummaryId(null);
                                    }
                                  },
                                  "Membership revoked."
                                )
                              }
                            >
                              Leave Circle
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
