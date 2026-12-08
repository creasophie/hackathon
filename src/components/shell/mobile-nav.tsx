"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BACKSTAGE, NAV } from "./nav-config";

export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    // Close the menu on navigation (adjusting state during render, not in an effect).
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center rounded-full ring-1 ring-inset ring-line"
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <span aria-hidden className="relative block h-3 w-4">
          <span className={`absolute left-0 top-0 h-px w-4 bg-ivory transition ${open ? "translate-y-1.5 rotate-45" : ""}`} />
          <span className={`absolute bottom-0 left-0 h-px w-4 bg-ivory transition ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
        </span>
      </button>
      {/* Portalled to <body>: the header's backdrop-filter would otherwise make it the containing block of this fixed panel. */}
      {open ? createPortal(
        <div id="mobile-nav" className="fixed inset-x-0 bottom-0 top-16 z-[55] overflow-y-auto bg-ink px-[var(--gutter)] py-8">
          <nav aria-label="Mobile" className="grid gap-1">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="display border-b border-line py-3 text-3xl">
                {item.label}
              </Link>
            ))}
            <Link href={signedIn ? "/me" : "/join"} className="display py-3 text-3xl text-signal">
              {signedIn ? "My profile" : "Join (by invitation)"}
            </Link>
            {!signedIn ? (
              <Link href="/login" className="py-2 text-ivory-dim">
                Sign in
              </Link>
            ) : null}
            <p className="eyebrow mt-6 mb-1">Behind the scenes</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {BACKSTAGE.map((item) => (
                <Link key={item.href} href={item.href} className="py-1 text-ivory-dim">
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
