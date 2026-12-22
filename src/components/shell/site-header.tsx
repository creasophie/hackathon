import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { joinRequests } from "@/db/schema";
import { getCurrentUser, isSteward } from "@/lib/session";
import { SiteMenu } from "./site-menu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  // Stewards see how many requests to join are waiting.
  const requests = user && isSteward(user) ? ((await db.select({ n: count() }).from(joinRequests).where(eq(joinRequests.status, "pending")))[0]?.n ?? 0) : null;
  return <SiteMenu signedIn={!!user} requests={requests} />;
}
