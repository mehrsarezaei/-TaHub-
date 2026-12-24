"use client";

import { useState, useRef } from "react";
import { useTranslations } from "next-intl";
import { restoreLanguage } from "@/i18n/preference";
import { authenticate, authMessage, type AuthInput } from "./session";

export function useAuthSubmit() {
  const t = useTranslations("Session");
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(input: AuthInput) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const account = await authenticate(input);
      restoreLanguage(account);
      const course = new URLSearchParams(window.location.search).get("course");
      window.location.replace(account.role === "student" && course && /^[1-9]\d*$/.test(course) && Number.isSafeInteger(Number(course)) ? "/courses/" + course : "/dashboard");
    } catch (error) {
      setNotice(t(authMessage(error)));
      setBusy(false);
      lock.current = false;
    }
  }

  return { busy, notice, setNotice, submit, busyLabel: t("busy") };
}
