"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchCurrentUser } from "@/services/auth.api";

type SessionState = "checking" | "signed-in" | "signed-out";

// The session lives in an httpOnly cookie, which page scripts cannot read, so
// whether someone is signed in is answered by the server rather than by
// anything stored in the browser.
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>("checking");

  useEffect(() => {
    fetchCurrentUser()
      .then(() => setState("signed-in"))
      .catch(() => setState("signed-out"));
  }, []);

  return state;
}

export function useRequireAuth() {
  const router = useRouter();
  const state = useSession();

  useEffect(() => {
    if (state === "signed-out") router.replace("/");
  }, [state, router]);

  return state === "signed-in";
}
