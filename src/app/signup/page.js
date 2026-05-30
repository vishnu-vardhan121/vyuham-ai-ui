import AppShell from "@/components/layout/AppShell";
import SignupForm from "@/components/auth/SignupForm";

export const metadata = {
  title: "Sign up | Vyuham-ai",
};

export default function SignupPage() {
  return (
    <AppShell>
      <SignupForm />
    </AppShell>
  );
}
