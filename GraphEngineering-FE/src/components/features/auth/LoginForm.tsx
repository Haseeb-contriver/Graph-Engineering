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
import { loginSchema, type LoginFormValues } from "@/lib/validators/auth";

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      await login(values);
      router.replace("/");
    } catch (error) {
      setServerError(getErrorMessage(error, "Unable to sign in. Check your credentials."));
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
            Sign in to your personal wellness space
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>
              Use your email and password to continue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError ? <Alert variant="error">{serverError}</Alert> : null}

              <div>
                <FieldLabel htmlFor="login-email" required>
                  Email
                </FieldLabel>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  hasError={Boolean(errors.email)}
                  {...register("email")}
                />
                <FieldError message={errors.email?.message} />
              </div>

              <div>
                <FieldLabel htmlFor="login-password" required>
                  Password
                </FieldLabel>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  hasError={Boolean(errors.password)}
                  {...register("password")}
                />
                <FieldError message={errors.password?.message} />
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Sign in
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-[#5a6d66]">
              New to the platform?{" "}
              <Link
                href="/register"
                className="font-medium text-[#1f6f62] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>

        <WellnessDisclaimer />
      </div>
    </div>
  );
}
