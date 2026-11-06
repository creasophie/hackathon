import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { LoginForm } from "@/components/people/auth-forms";
import { getCurrentUser } from "@/lib/session";
import { safeNext } from "@/lib/people";
import { emailEnabled } from "@/lib/email";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = safeNext(next, "");
  if (await getCurrentUser()) redirect(safe || "/me");
  return (
    <>
      <PageHeader eyebrow="Welcome back" title="Sign in" />
      <div className="wrap max-w-md py-12">
        <LoginForm next={safe} canReset={emailEnabled()} />
      </div>
    </>
  );
}
