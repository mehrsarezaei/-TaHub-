"use client";

import { Feedback, feedbackAction } from "@/components/ui/feedback";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { currentUser, liveAuth, logout, type SessionUser } from "@/lib/auth/session";

const Session = createContext<SessionUser | null>(null);
export const useSessionUser = () => useContext(Session);

export default function SessionGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  return liveAuth ? <CheckSession key={path} path={path}>{children}</CheckSession> : children;
}

function CheckSession({ children, path }: { children: ReactNode; path: string }) {
  const t = useTranslations("Session");
  const [user, setUser] = useState<SessionUser | null>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    currentUser(controller.signal).then((account) => {
      if (!controller.signal.aborted) setUser(account);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        if (/^\/courses\/[1-9]\d*\/?$/.test(path)) setUser(null);
        else window.location.replace("/login");
      }
      else setFailed(true);
    });
    return () => controller.abort();
  }, [path]);
  if (user === null) return <>{children}</>;
  if (!user) return (
    <main className="m-auto p-6 text-center">
      <Feedback kind={failed ? "error" : "loading"} message={t(failed ? "unavailable" : "loading")}>
        {failed && <button className={feedbackAction} onClick={() => window.location.reload()}>{t("retry")}</button>}
      </Feedback>
    </main>
  );
  const denied = path === "/courses/new" && user.role === "student";
  return (
    <Session.Provider value={user}>
      {denied ? (
        <main className="m-auto p-6 text-center">
          <Feedback kind="error" message={t("denied")}>
            <Link className={feedbackAction} href="/dashboard">{t("back")}</Link>
          </Feedback>
        </main>
      ) : children}
    </Session.Provider>
  );
}

export function AccountMenu() {
  const user = useSessionUser();
  const t = useTranslations("Session");
  const live = useTranslations("LiveCourses");
  const nav = useTranslations("Navigation");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const style = "flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-[#CBD7E3] px-3 text-sm hover:bg-[#EEF3F8]";
  if (!user) return <Link href="/login" className={style}><LogOut aria-hidden="true" className="size-4 rtl:rotate-180" />{live("login")}</Link>;

  async function signOut() {
    setBusy(true);
    setFailed(false);
    try {
      await logout();
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setFailed(true);
        setBusy(false);
        return;
      }
    }
    window.location.replace("/login");
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="truncate text-xs sm:text-sm"><bdi>{user.full_name}</bdi> · {t(user.role)}</span>
      <button className={style} disabled={busy} onClick={signOut}>{nav("logout")}</button>
      {failed && <p role="alert" className="absolute inset-x-4 top-16 z-20 rounded-xl bg-red-50 p-3 text-red-800">{t("logoutFailed")}</p>}
    </div>
  );
}
