"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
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
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/api";
import { formatDisplayDateTime } from "@/lib/utils";
import {
  accountUpdateSchema,
  type AccountUpdateFormValues,
} from "@/lib/validators/auth";

export function AccountSection() {
  const { user, updateAccount } = useAuth();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AccountUpdateFormValues>({
    resolver: zodResolver(accountUpdateSchema),
    defaultValues: {
      email: user?.email ?? "",
      full_name: user?.full_name ?? "",
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({
      email: user.email,
      full_name: user.full_name,
    });
  }, [user, reset]);

  async function onSubmit(values: AccountUpdateFormValues) {
    setFeedback(null);
    try {
      await updateAccount(values);
      setFeedback({
        type: "success",
        message: "Account information updated.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not update account details."),
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account Information</CardTitle>
        <CardDescription>
          Manage your primary email and account name
          {user?.date_joined
            ? ` • Member since ${formatDisplayDateTime(user.date_joined)}`
            : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {feedback ? (
            <Alert variant={feedback.type}>{feedback.message}</Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="settings-email" required>
                Email
              </FieldLabel>
              <Input
                id="settings-email"
                type="email"
                hasError={Boolean(errors.email)}
                {...register("email")}
              />
              <FieldError message={errors.email?.message} />
            </div>

            <div>
              <FieldLabel htmlFor="settings-full-name">Full name</FieldLabel>
              <Input
                id="settings-full-name"
                hasError={Boolean(errors.full_name)}
                {...register("full_name")}
              />
              <FieldError message={errors.full_name?.message} />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" isLoading={isSubmitting}>
              Save Account
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
