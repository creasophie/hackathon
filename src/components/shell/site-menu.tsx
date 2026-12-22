"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "./nav-config";

/** The fixed bar and the full-screen menu. Numbering counts only the items this person can see. */
export function SiteMenu({ signedIn, requests = null }: { signedIn: boolean; requests?: number | null }) {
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = NAV.filter((n) => !n.members || signedIn);

  return (
    <>
      <header className="wp-bar">
        <Link href="/" aria-label="World Peace Goes Public, home">
          <b className="font-normal">World Peace Goes Public</b>
        </Link>
        <button type="button" className="wp-menubtn" aria-expanded={open} aria-controls="wp-menu" onClick={() => setOpen((o) => !o)}>
          <span>{open ? "Close" : "Menu"}</span>
          <i aria-hidden="true" />
        </button>
      </header>
      <nav id="wp-menu" aria-label="Menu" className={`wp-menu${open ? " open" : ""}`} aria-hidden={!open} inert={!open}>
        {items.map((item, i) => (
          <Link key={item.href} href={item.href}>
            <i>{String(i + 1).padStart(2, "0")}</i>
            {item.label}
          </Link>
        ))}
        {signedIn ? (
          <>
            {requests !== null ? (
              <Link href="/people/requests" className="act">
                <i />
                Requests to join{requests ? ` (${requests})` : ""}
              </Link>
            ) : null}
            <Link href="/me" className="act">
              <i />
              My profile
            </Link>
            <Link href="/logout" className="act">
              <i />
              Log out
            </Link>
          </>
        ) : (
          <>
            <Link href="/join" className="act">
              <i />
              Join by invitation
            </Link>
            <Link href="/login" className="act">
              <i />
              Log in
            </Link>
          </>
        )}
        <p className="foot">Friday 22 January 2027 / De Waag Society, Amsterdam</p>
      </nav>
    </>
  );
}
