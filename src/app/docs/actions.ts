"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { documentRevisions, documents, type DocumentKind } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";
import { optStr, str, uniqueSlug } from "@/lib/utils";

const KINDS: DocumentKind[] = ["guide", "minutes", "plan", "knowledge", "decision_record"];

export async function createDoc(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to write docs." };
  const title = str(fd.get("title"));
  const body = str(fd.get("body"));
  const kind = (str(fd.get("kind")) || "knowledge") as DocumentKind;
  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "Title needs at least 3 characters.";
  if (!KINDS.includes(kind)) fieldErrors.kind = "Choose a kind.";
  if (Object.keys(fieldErrors).length) return { error: "Please check the form.", fieldErrors };
  const slug = uniqueSlug(title);
  const [d] = await db
    .insert(documents)
    .values({ slug, title, body, kind, workstreamId: optStr(fd.get("workstreamId")), authorId: user.id, updatedById: user.id })
    .returning();
  await db.insert(documentRevisions).values({ documentId: d.id, title, body, editorId: user.id, note: "Created" });
  await logActivity({ actorId: user.id, verb: "wrote", targetType: "document", targetId: d.id, summary: `wrote doc “${title}”`, href: `/docs/${slug}` });
  revalidatePath("/docs", "layout");
  revalidatePath("/organise", "layout");
  return { ok: true, message: "Doc created.", id: slug };
}

export async function updateDoc(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to edit docs." };
  const id = str(fd.get("id"));
  const title = str(fd.get("title"));
  const body = str(fd.get("body"));
  if (title.length < 3) return { error: "Please check the form.", fieldErrors: { title: "Title needs at least 3 characters." } };
  const [existing] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!existing) return { error: "Doc not found." };
  if (existing.title === title && existing.body === body) return { error: "Nothing changed." };
  await db.update(documents).set({ title, body, updatedById: user.id, updatedAt: new Date() }).where(eq(documents.id, id));
  await db.insert(documentRevisions).values({ documentId: id, title, body, editorId: user.id, note: optStr(fd.get("note")) });
  await logActivity({ actorId: user.id, verb: "edited", targetType: "document", targetId: id, summary: `edited doc “${title}”`, href: `/docs/${existing.slug}` });
  revalidatePath("/docs", "layout");
  return { ok: true, message: "Saved. A new revision was recorded." };
}
