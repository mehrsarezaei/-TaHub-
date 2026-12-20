"use client";

import { useState, useRef } from "react";
import { useTranslations } from "next-intl";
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
      await authenticate(input);
      window.location.replace("/dashboard");
    } catch (error) {
      setNotice(t(authMessage(error)));
      setBusy(false);
      lock.current = false;
    }
  }

  return { busy, notice, setNotice, submit, busyLabel: t("busy") };
}
