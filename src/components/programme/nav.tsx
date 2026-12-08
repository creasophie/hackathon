import { Tabs } from "@/components/ui";

export function ProgrammeTabs({ active }: { active: string }) {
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
