import WorkspaceActions from "@/components/ui/workspace-actions";
import { Banner } from "@/components/bulletins";
import { getTranslations } from "next-intl/server";
import SessionGate from "@/components/auth/session-gate";
import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const skip = (await getTranslations("Navigation"))("skip");
  return (
    <SessionGate>
    <WorkspaceActions>
    <div className="workspace-shell flex min-h-screen">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:p-4">{skip}</a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main-content" tabIndex={-1} className="auth-pattern flex-1 bg-[#F5F7FA] p-3 text-[#18283A] sm:p-8"><Banner />{children}</main>
      </div>
    </div>
    </WorkspaceActions>
    </SessionGate>
  );
}