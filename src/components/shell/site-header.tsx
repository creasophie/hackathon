import { getCurrentUser } from "@/lib/session";
import { SiteMenu } from "./site-menu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return <SiteMenu signedIn={!!user} />;
}
