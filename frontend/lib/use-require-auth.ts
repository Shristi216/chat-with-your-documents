"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readToken } from "./token";

// Pages render on the client before the token can be read, so they wait for
// this to report a signed-in user instead of flashing their content first.
export function useRequireAuth() {
  const router = useRouter();
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    if (readToken()) {
      setIsSignedIn(true);
    } else {
      router.replace("/");
    }
  }, [router]);

  return isSignedIn;
}
