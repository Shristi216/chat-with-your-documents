"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Button from "@/common-util/components/button";
import { logOut } from "@/services/auth.api";

const links = [
  { href: "/documents", label: "Documents" },
  { href: "/chat", label: "Chat" },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await logOut();
    router.replace("/");
  }

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-4xl items-center px-4 py-3 sm:px-6">
        <Link
          href="/documents"
          className="hidden text-sm font-semibold tracking-tight text-slate-900 sm:block"
        >
          Chat with your documents
        </Link>

        <span className="mx-4 hidden h-5 w-px bg-slate-200 sm:block" />

        <div className="flex gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                pathname === link.href
                  ? "bg-slate-100 font-medium text-slate-900"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <Button variant="quiet" onClick={signOut} className="ml-auto">
          Sign out
        </Button>
      </nav>
    </header>
  );
}
