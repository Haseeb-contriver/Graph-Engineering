"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldError,
  FieldLabel,
  Input,
} from "@/components/ui";
import { useInviteSupporter } from "@/hooks/useCareCircle";
import { getErrorMessage } from "@/lib/api";
import {
  CARE_CIRCLE_PERMISSION_META,
  careCircleInviteSchema,
  DEFAULT_CARE_CIRCLE_PERMISSIONS,
  type CareCircleInviteFormInput,
  type CareCircleInviteFormValues,
} from "@/lib/validators/care-circle";

export function InviteSupporterForm() {
  const inviteMutation = useInviteSupporter();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CareCircleInviteFormInput, unknown, CareCircleInviteFormValues>({
    resolver: zodResolver(careCircleInviteSchema),
    defaultValues: {
      supporter_email: "",
      relationship_label: "",
      permissions: { ...DEFAULT_CARE_CIRCLE_PERMISSIONS },
    },
  });

  async function onSubmit(values: CareCircleInviteFormValues) {
    setFeedback(null);
    try {
      await inviteMutation.mutateAsync({
        supporter_email: values.supporter_email,
        relationship_label: values.relationship_label,
        permissions: values.permissions,
      });
      setFeedback({
        type: "success",
        message: `Invitation sent to ${values.supporter_email}. All uncheck permissions remain private.`,
      });
      reset({
        supporter_email: "",
        relationship_label: "",
        permissions: { ...DEFAULT_CARE_CIRCLE_PERMISSIONS },
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not send invitation."),
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#1f6f62]" aria-hidden="true" />
          Invite a Trusted Supporter
        </CardTitle>
        <CardDescription>
          All sharing permissions default to off. Opt in only to the specific
          categories you want this supporter to view once accepted.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {feedback ? (
            <Alert variant={feedback.type}>{feedback.message}</Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="invite-email" required>
                Supporter email
              </FieldLabel>
              <Input
                id="invite-email"
                type="email"
                placeholder="supporter@example.com"
                hasError={Boolean(errors.supporter_email)}
                {...register("supporter_email")}
              />
              <FieldError message={errors.supporter_email?.message} />
            </div>

            <div>
              <FieldLabel htmlFor="invite-relationship">
                Relationship label
              </FieldLabel>
              <Input
                id="invite-relationship"
                placeholder="e.g., Sister, Close Friend, Mentor"
                hasError={Boolean(errors.relationship_label)}
                {...register("relationship_label")}
              />
              <FieldError message={errors.relationship_label?.message} />
            </div>
          </div>

          <div className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#4d625b]">
              Initial Opt-In Sharing Permissions (All Default Off)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {CARE_CIRCLE_PERMISSION_META.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-start gap-2.5 rounded-md border border-[#e6eeea] bg-white p-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                    {...register(`permissions.${perm.key}`)}
                  />
                  <span>
                    <span className="block text-xs font-semibold text-[#14221e]">
                      {perm.label}
                    </span>
                    <span className="block text-[11px] text-[#5a6d66]">
                      {perm.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" isLoading={inviteMutation.isPending}>
              Send Invitation
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
