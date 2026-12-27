"use client";

import { useEffect } from "react";
import { referralPattern, referralStorageKey } from "@/lib/referral";

export function ReferralCapture() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (code && referralPattern.test(code)) sessionStorage.setItem(referralStorageKey, code.toUpperCase());
  }, []);
  return null;
}
