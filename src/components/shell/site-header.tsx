import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { Avatar } from "@/components/ui/avatar";
import { LinkButton } from "@/components/ui/button";
import { NAV } from "./nav-config";
import { MobileNav } from "./mobile-nav";
import { BrandMark } from "./brand-mark";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-ink/85 backdrop-blur-xl">
      <div className="wrap flex h-16 items-center gap-4 xl:gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="World Peace Goes Public — home">
          <BrandMark className="size-8" />
          <span className="text-[0.78rem] font-semibold uppercase leading-[1.1] tracking-[0.05em]">
            World Peace
            <br />
            Goes Public
          </span>
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-0 lg:flex xl:gap-0.5">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-full px-2 py-1.5 text-[0.82rem] text-ivory-dim transition hover:bg-signal/8 hover:text-ivory xl:px-2.5 xl:text-sm">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <Link href="/me" className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ring-1 ring-inset ring-line hover:ring-line-strong">
              <Avatar seed={user.avatarSeed} name={user.name} size={28} />
              <span className="hidden text-sm sm:inline lg:hidden xl:inline">{user.name.split(" ")[0]}</span>
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden px-3 text-sm text-ivory-dim hover:text-ivory sm:inline">
                Sign in
              </Link>
              <LinkButton href="/join" size="sm">
                Join
              </LinkButton>
            </>
          )}
          <MobileNav signedIn={!!user} />
        </div>
      </div>
    </header>
  );
}
