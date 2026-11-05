import { Tabs } from "@/components/ui";

export function ProgrammeTabs({ active }: { active: string }) {
  return (
    <div className="wrap pt-6">
      <Tabs
        active={active}
        items={[
          { href: "/programme", label: "Overview" },
          { href: "/programme/themes", label: "Themes" },
          { href: "/programme/challenges", label: "Challenges" },
          { href: "/programme/speakers", label: "Experts & speakers" },
          { href: "/programme/schedule", label: "Schedule" },
        ]}
      />
    </div>
  );
}
