"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthTabs from "./auth-tabs";
import BrandPanel from "./brand-panel";
import Button from "@/common-util/components/button";
import ErrorMessage from "@/common-util/components/error-message";
import PasswordField from "@/common-util/components/password-field";
import TextField from "@/common-util/components/text-field";
import { useSession } from "@/common-util/hooks/use-session";
import { logIn, signUp } from "@/services/auth.api";

export default function AuthView() {
  const router = useRouter();
  const session = useSession();
  const [isNewAccount, setIsNewAccount] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (session === "signed-in") router.replace("/documents");
  }, [session, router]);

  function switchTab(nextIsNewAccount: boolean) {
    setIsNewAccount(nextIsNewAccount);
    setErrorMessage("");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      if (isNewAccount) {
        await signUp(email, password);
      } else {
        await logIn(email, password);
      }
      router.replace("/documents");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <BrandPanel />

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <h2 className="text-xl font-semibold text-slate-900">
            {isNewAccount ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isNewAccount
              ? "Your documents are private to this account."
              : "Sign in to reach your documents."}
          </p>

          <div className="mt-6">
            <AuthTabs isNewAccount={isNewAccount} onChange={switchTab} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <TextField
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <PasswordField
              label="Password"
              required
              minLength={8}
              autoComplete={isNewAccount ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              hint={isNewAccount ? "At least 8 characters" : undefined}
            />

            <ErrorMessage message={errorMessage} />

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Please wait" : isNewAccount ? "Create account" : "Sign in"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
