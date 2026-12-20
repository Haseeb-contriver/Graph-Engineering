import { PublicOnlyGuard } from "@/components/layout/AuthGuard";
import { RegisterForm } from "@/components/features/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <PublicOnlyGuard>
      <RegisterForm />
    </PublicOnlyGuard>
  );
}
