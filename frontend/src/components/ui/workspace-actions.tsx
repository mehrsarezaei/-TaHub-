"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { CircleCheck, CircleHelp, X } from "lucide-react";

type Actions = {
  ask: (title: string, detail: string) => Promise<boolean>;
  notify: (message?: string) => void;
};
const Context = createContext<Actions | null>(null);

export function useWorkspaceActions() {
  const actions = useContext(Context);
  if (!actions) throw new Error("Missing WorkspaceActions");
  return actions;
}

export default function WorkspaceActions({
  children,
}: {
  children: ReactNode;
}) {
  const t = useTranslations("Workspace");
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<((accepted: boolean) => void) | null>(null);
  const [question, setQuestion] = useState<{ title: string; detail: string }>();
  const [toast, setToast] = useState<{ message: string }>();

  useEffect(
    () => () => {
      pending.current?.(false);
      pending.current = null;
    },
    [],
  );
  useEffect(() => {
    if (question) dialog.current?.showModal();
  }, [question]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function ask(title: string, detail: string) {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      pending.current = resolve;
      setQuestion({ title, detail });
    });
  }
  function finish(accepted: boolean) {
    dialog.current?.close();
    pending.current?.(accepted);
    pending.current = null;
    setQuestion(undefined);
  }
  function notify(message = t("saved")) {
    setToast({ message });
  }

  return (
    <Context.Provider value={{ ask, notify }}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="decision-title"
        aria-describedby="decision-description"
        onCancel={(event) => {
          event.preventDefault();
          finish(false);
        }}
        className="fixed inset-0 m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-white p-6 text-[#24384D] shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center gap-3">
          <CircleHelp
            aria-hidden
            className="size-11 shrink-0 rounded-2xl bg-orange-50 p-2 text-orange-700"
          />
          <h2 id="decision-title" className="text-xl font-bold">
            {question?.title}
          </h2>
        </div>
        <p
          id="decision-description"
          className="my-5 whitespace-pre-line wrap-anywhere leading-8 text-slate-700"
        >
          {question?.detail}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            className="min-h-12 rounded-xl border border-slate-300 font-bold hover:bg-slate-100"
            onClick={() => finish(false)}
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            data-confirm
            className="min-h-12 rounded-xl bg-blue-700 font-bold text-white hover:bg-blue-800"
            onClick={() => finish(true)}
          >
            {t("accept")}
          </button>
        </div>
      </dialog>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-5 z-50 mx-auto max-w-md"
      >
        {toast && (
          <div className="flex items-center gap-3 rounded-2xl bg-[#153F36] px-4 py-2 text-white shadow-xl">
            <CircleCheck aria-hidden className="shrink-0 text-emerald-200" />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              aria-label={t("dismiss")}
              className="pointer-events-auto grid size-11 place-items-center rounded-xl hover:bg-white/10"
              onClick={() => setToast(undefined)}
            >
              <X size={18} />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
