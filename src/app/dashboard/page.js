import AppShell from "@/components/layout/AppShell";
import DashboardContent from "@/components/auth/DashboardContent";

export const metadata = {
  title: "Dashboard | Vyuham-ai",
};

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}
