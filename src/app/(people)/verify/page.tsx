import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { LinkButton, PageHeader } from "@/components/ui";
import { consumeToken } from "@/lib/email";

export const metadata: Metadata = { title: "Confirm email" };
export const dynamic = "force-dynamic";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const userId = token ? await consumeToken(token, "verify") : null;
  if (userId) await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
  return (
    <PageHeader
      eyebrow="Account"
      title={userId ? "Email confirmed." : "This link doesn't work."}
      lede={userId ? "Thank you. Your account is confirmed." : "It may have expired or been used already. Sign in and resend the confirmation email from your profile."}
      actions={<LinkButton href={userId ? "/me" : "/login?next=/me"}>{userId ? "Go to your profile" : "Sign in"}</LinkButton>}
    />
  );
}
