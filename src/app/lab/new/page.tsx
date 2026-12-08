import type { Metadata } from "next";
import { Card, PageHeader, Section } from "@/components/ui";
import { NewConversationForm } from "@/components/lab/forms";
import { getThemes } from "@/lib/programme";
import { groupsForUser } from "@/lib/people";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New conversation · Lab" };

export default async function NewConversationPage({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  const user = await requireUser("/lab/new");
  const { theme } = await searchParams;
  const [themes, groups] = await Promise.all([getThemes(), groupsForUser(user.id)]);
  return (
    <>
      <PageHeader eyebrow="Lab" title="New conversation" lede="Add what your group talked about. You can also create it first and add the transcript later." />
      <Section>
        <Card className="max-w-3xl">
          <NewConversationForm
            themes={themes.map((t) => ({ id: t.id, title: t.parentId ? `↳ ${t.title}` : t.title }))}
            groups={groups.map((g) => ({ id: g.id, title: g.name }))}
            defaultTheme={themes.some((t) => t.id === theme) ? theme : undefined}
          />
        </Card>
      </Section>
    </>
  );
}
