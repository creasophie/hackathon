import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { BACKSTAGE, NAV } from "./nav-config";

export async function SiteFooter() {
  const user = await getCurrentUser();
  return (
    <footer className="wp-foot mt-24">
      <nav aria-label="Footer">
        {NAV.filter((n) => !n.members || user).map((n) => (
          <Link key={n.href} href={n.href}>
            {n.label}
          </Link>
        ))}
        <Link href="/privacy">Privacy</Link>
        {user ? <Link href="/logout">Log out</Link> : <Link href="/login">Log in</Link>}
      </nav>
      <nav aria-label="Behind the scenes">
        {BACKSTAGE.map((n) => (
          <Link key={n.href} href={n.href}>
            {n.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
