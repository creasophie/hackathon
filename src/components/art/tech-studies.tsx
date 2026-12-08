import Link from "next/link";
import { TechStudy, type TechKind } from "./tech-study";

/** Four interactive generative studies (AI, blockchain, biotech, robotics), on the night sky. */
export function TechStudies() {
  return (
    <div className="sky grid gap-px overflow-hidden rounded-[var(--radius)] sm:grid-cols-2">
      {STACK.map((s) => (
        <Link key={s.kind} href={s.href} className="group transition hover:bg-white/5">
          <TechStudy kind={s.kind} label={s.alt} />
          <div className="border-t border-sky-line p-6">
            <p className="font-mono text-xs uppercase tracking-[0.12em]" style={{ color: s.color }}>{s.tag}</p>
            <p className="display mt-2 text-3xl">{s.title}</p>
            <p className="mt-2 text-sm text-sky-fg-dim">{s.body}</p>
            <p className="mt-4 text-sm opacity-80 transition group-hover:opacity-100">{s.cta} →</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

const STACK: { kind: TechKind; tag: string; title: string; body: string; cta: string; href: string; color: string; alt: string }[] = [
  {
    kind: "ai",
    tag: "AI & collective intelligence",
    title: "Seeing escalation coming",
    body: "Models that read weak signals across languages and communities, so prevention can start before violence does.",
    cta: "Early-warning challenges",
    href: "/themes/early-warning-collective-intelligence",
    color: "#9085e9",
    alt: "Generative neural lattice whose activations ripple toward the pointer",
  },
  {
    kind: "chain",
    tag: "Blockchain & verification",
    title: "Commitments you can check",
    body: "Tamper-evident records for ceasefires, aid and outcome payments, the trust infrastructure a peace economy needs.",
    cta: "Trust infrastructure",
    href: "/themes/trust-infrastructure",
    color: "#199e70",
    alt: "Generative chain of blocks being appended and linked",
  },
  {
    kind: "bio",
    tag: "Biotech & health",
    title: "Resilience as infrastructure",
    body: "Health, food and water security remove the pressures that conflicts grow from. Prevention is also biology.",
    cta: "Propose a theme",
    href: "/themes",
    color: "#c98500",
    alt: "Generative double helix whose twist follows the pointer",
  },
  {
    kind: "robotics",
    tag: "Robotics & hardware",
    title: "Machines that rebuild",
    body: "Demining, reconstruction and logistics: hardware that reaches where people can't safely go.",
    cta: "Submit a challenge",
    href: "/programme/challenges",
    color: "#3987e5",
    alt: "Generative robotic arm reaching for the pointer using inverse kinematics",
  },
];
