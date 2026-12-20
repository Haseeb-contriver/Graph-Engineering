import { PublicOnlyGuard } from "@/components/layout/AuthGuard";
import { LoginForm } from "@/components/features/auth/LoginForm";

export default function LoginPage() {
  return (
    <PublicOnlyGuard>
      <LoginForm />
    </PublicOnlyGuard>
  );
}
