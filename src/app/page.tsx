import { PageHeader } from "@/components/ui/layout-bits";
import { LinkButton } from "@/components/ui/button";

// TEMPORARY — replaced by the design/home agent.
export default function Home() {
  return (
    <PageHeader
      eyebrow="World Peace Goes Public · Hackathon"
      title="Where the initiative actually happens."
      lede="Planned for mid-January 2027 in Amsterdam."
      actions={<LinkButton href="/join">Join the initiative</LinkButton>}
    />
  );
}
