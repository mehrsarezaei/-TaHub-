import type { ReactNode } from "react";
import { CircleAlert, Inbox, LoaderCircle } from "lucide-react";

const variants = {
  loading: { Icon: LoaderCircle, style: "border-blue-100 bg-blue-50/70 text-blue-900" },
  empty: { Icon: Inbox, style: "border-dashed border-slate-300 bg-slate-50 text-slate-700" },
  error: { Icon: CircleAlert, style: "border-red-200 bg-red-50 text-red-900" },
};

export function Feedback({ kind, message, children }: {
  kind: keyof typeof variants;
  message: string;
  children?: ReactNode;
}) {
  const { Icon, style } = variants[kind];
  return (
    <div className={"flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border p-4 " + style}>
      <Icon aria-hidden size={21} className={kind === "loading" ? "motion-safe:animate-spin" : undefined} />
      <p role={kind === "error" ? "alert" : "status"} className="min-w-0 flex-1 basis-40 wrap-anywhere leading-7">
        {message}
      </p>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}

export const feedbackAction = "inline-flex min-h-11 items-center justify-center rounded-xl border border-current bg-white px-4 text-sm font-bold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2";
