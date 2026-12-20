import SessionGate from "@/components/auth/session-gate";
import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionGate>
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="auth-pattern flex-1 bg-[#F5F7FA] p-4 text-[#18283A] sm:p-8">{children}</main>
      </div>
    </div>
    </SessionGate>
  );
}