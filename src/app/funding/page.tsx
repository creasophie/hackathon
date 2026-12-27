import { Section } from "@/components/ui";
import { ResourcesHeader } from "@/components/resources/resources-header";

export const metadata = { title: "Funding" };

export default function FundingPage() {
  return (
    <main>
      <ResourcesHeader
        active="/funding"
        title={<>Funding peace<br />in the open</>}
        lede={<>Who pays for what on which terms? All visible here.<br />Funding approaches are still being explored together.</>}
      />
      <Section>
        <p className="display text-3xl">In the making</p>
      </Section>
    </main>
  );
}
