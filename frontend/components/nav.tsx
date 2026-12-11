"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logOut } from "@/lib/api";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/documents", label: "Documents" },
  { href: "/chat", label: "Chat" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await logOut();
    router.replace("/");
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3">
        <div className="flex gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                pathname === link.href
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <Button variant="quiet" onClick={signOut}>
          Sign out
        </Button>
      </nav>
    </header>
  );
}
