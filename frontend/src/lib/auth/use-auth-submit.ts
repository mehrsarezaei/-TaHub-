"use client";

import { useState, useRef } from "react";
import { useTranslations } from "next-intl";
import { restoreLanguage } from "@/i18n/preference";
import { authenticate, authMessage, type AuthInput } from "./session";

export function useAuthSubmit() {
  const t = useTranslations("Session");
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setMessage] = useState("");
  const [inactive, setInactive] = useState(false);
  function setNotice(message: string) {
    setMessage(message);
    setInactive(false);
  }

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
      const reason = authMessage(error);
      setNotice(t(reason));
      setInactive(reason === "inactive");
      setBusy(false);
      lock.current = false;
    }
  }

  return { busy, inactive, notice, setNotice, submit, busyLabel: t("busy") };
}
