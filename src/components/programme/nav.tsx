import { Tabs } from "@/components/ui";

export function ProgrammeTabs({ active, signedIn = true }: { active: string; signedIn?: boolean }) {
  if (!signedIn) return null;
  return (
    <div className="wrap pt-6">
      <Tabs
        active={active}
        items={[
          { href: "/programme", label: "How the day works" },
          { href: "/programme/schedule", label: "Sessions & ideas" },
          { href: "/programme/challenges", label: "Challenges" },
        ]}
      />
    </div>
  );
}
