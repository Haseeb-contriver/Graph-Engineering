"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { WellnessDisclaimer } from "@/components/layout/WellnessDisclaimer";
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
import { env } from "@/lib/env";
import { registerSchema, type RegisterFormValues } from "@/lib/validators/auth";

export function RegisterForm() {
  const router = useRouter();
  const { register: registerAccount } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      password_confirm: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      await registerAccount(values);
      router.replace("/onboarding");
    } catch (error) {
      setServerError(
        getErrorMessage(error, "Unable to create your account. Please review your details.")
      );
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f8f7] px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#1f6f62] text-base font-bold text-white">
            MW
          </div>
          <h1 className="text-2xl font-semibold text-[#14221e]">{env.appName}</h1>
          <p className="mt-1 text-sm text-[#5a6d66]">
            Create your private personal wellness account
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create Account</CardTitle>
            <CardDescription>
              Start tracking daily observations, routines, and personal goals.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError ? <Alert variant="error">{serverError}</Alert> : null}

              <div>
                <FieldLabel htmlFor="register-full-name">Full name</FieldLabel>
                <Input
                  id="register-full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  hasError={Boolean(errors.full_name)}
                  {...register("full_name")}
                />
                <FieldError message={errors.full_name?.message} />
              </div>

              <div>
                <FieldLabel htmlFor="register-email" required>
                  Email
                </FieldLabel>
                <Input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  hasError={Boolean(errors.email)}
                  {...register("email")}
                />
                <FieldError message={errors.email?.message} />
              </div>

              <div>
                <FieldLabel htmlFor="register-password" required>
                  Password
                </FieldLabel>
                <Input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  hasError={Boolean(errors.password)}
                  {...register("password")}
                />
                <FieldError message={errors.password?.message} />
              </div>

              <div>
                <FieldLabel htmlFor="register-password-confirm" required>
                  Confirm password
                </FieldLabel>
                <Input
                  id="register-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  hasError={Boolean(errors.password_confirm)}
                  {...register("password_confirm")}
                />
                <FieldError message={errors.password_confirm?.message} />
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Create account
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-[#5a6d66]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-[#1f6f62] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>

        <WellnessDisclaimer />
      </div>
    </div>
  );
}
