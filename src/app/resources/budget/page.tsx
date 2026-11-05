import { Card, EmptyState, Progress, Section, Stat, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/resources/action-form";
import { ResourcesHeader } from "@/components/resources/resources-header";
import { budgetSummary, BUDGET_KINDS, BUDGET_STATUSES, getBudgetLines, type BudgetLine } from "@/lib/resources";
import { getCurrentUser, isSteward } from "@/lib/session";
import { euro, humanize } from "@/lib/utils";
import { deleteBudgetLine, saveBudgetLine } from "../actions";

export const metadata = { title: "Budget" };
const PATH = "/resources/budget";

function LineFields({ line }: { line?: BudgetLine }) {
  const p = line?.id ?? "new";
  return (
    <>
      {line ? <input type="hidden" name="id" value={line.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Kind" htmlFor={`k-${p}`}>
          <Select id={`k-${p}`} name="kind" defaultValue={line?.kind ?? "expense"}>
            {BUDGET_KINDS.map((k) => (
              <option key={k} value={k}>
                {humanize(k)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category" htmlFor={`c-${p}`}>
          <Input id={`c-${p}`} name="category" required defaultValue={line?.category} />
        </Field>
        <Field label="Amount (€)" htmlFor={`a-${p}`}>
          <Input id={`a-${p}`} name="amount" inputMode="numeric" required defaultValue={line?.amount} />
        </Field>
        <Field label="Status" htmlFor={`s-${p}`}>
          <Select id={`s-${p}`} name="status" defaultValue={line?.status ?? "estimate"}>
            {BUDGET_STATUSES.map((k) => (
              <option key={k} value={k}>
                {humanize(k)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Title" htmlFor={`t-${p}`}>
        <Input id={`t-${p}`} name="title" required defaultValue={line?.title} />
      </Field>
      <Field label="Notes" htmlFor={`n-${p}`}>
        <Textarea id={`n-${p}`} name="notes" rows={2} defaultValue={line?.notes ?? ""} />
      </Field>
    </>
  );
}

export default async function BudgetPage() {
  const [user, lines] = await Promise.all([getCurrentUser(), getBudgetLines()]);
  const steward = isSteward(user);
  const sum = budgetSummary(lines);

  return (
    <main>
      <ResourcesHeader
        active={PATH}
        title="Open budget"
        lede="Every euro planned and every euro committed, visible to everyone. Figures marked “estimate” are rough and open for discussion."
      />
      <Section>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Planned expenses" value={euro(sum.planned)} hint={`${euro(sum.committedExpenses)} committed or paid`} />
          <Stat label="Committed income" value={euro(sum.committedIncome)} hint={`${euro(sum.expectedIncome)} incl. estimates`} accent="var(--lime)" />
          <Stat label="Funding gap" value={euro(sum.gap)} hint="Planned expenses minus committed income" accent="var(--signal)" />
        </div>
        <Progress value={sum.coverage} color="var(--lime)" className="mt-4" />
        <p className="mt-2 text-xs text-ivory-mute">{Math.round(sum.coverage * 100)}% covered</p>
      </Section>

      {BUDGET_KINDS.map((kind) => {
        const rows = lines.filter((l) => l.kind === kind);
        const total = rows.reduce((s, l) => s + l.amount, 0);
        return (
          <Section key={kind} title={kind === "expense" ? "Expenses" : "Income"} eyebrow={`${rows.length} lines · ${euro(total)}`} className="pt-0">
            {rows.length === 0 ? (
              <EmptyState
                title={kind === "income" ? "No income committed yet" : "No expense lines yet"}
                body={kind === "income" ? "Know a funder? Introduce a partner or offer a contribution." : "Stewards can add the first line below."}
                action={
                  kind === "income" ? (
                    <a href="/resources/partners#introduce" className="text-sm text-signal hover:underline">
                      Introduce a partner →
                    </a>
                  ) : undefined
                }
              />
            ) : (
              <div className="-mx-4 overflow-x-auto px-4">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="eyebrow border-b border-line">
                    <tr>
                      <th className="py-2 pr-4 font-normal">Category</th>
                      <th className="py-2 pr-4 font-normal">Line</th>
                      <th className="py-2 pr-4 font-normal">Status</th>
                      <th className="py-2 pr-4 text-right font-normal">Amount</th>
                      {steward ? <th className="py-2 font-normal" /> : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((l) => (
                      <tr key={l.id} className="align-top">
                        <td className="py-3 pr-4 text-ivory-dim">{l.category}</td>
                        <td className="py-3 pr-4">
                          <p>{l.title}</p>
                          {l.notes ? <p className="text-xs text-ivory-mute">{l.notes}</p> : null}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={l.status} />
                        </td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">{euro(l.amount)}</td>
                        {steward ? (
                          <td className="py-3">
                            <details>
                              <summary className="cursor-pointer text-xs text-ivory-mute hover:text-ivory">Edit</summary>
                              <div className="mt-3 w-[min(80vw,560px)] rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-line">
                                <ActionForm action={saveBudgetLine} submitLabel="Save" reset={false}>
                                  <LineFields line={l} />
                                </ActionForm>
                                <form action={deleteBudgetLine} className="mt-3">
                                  <input type="hidden" name="id" value={l.id} />
                                  <button className="text-xs text-danger hover:underline">Delete line</button>
                                </form>
                              </div>
                            </details>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-line-strong">
                      <td colSpan={3} className="py-3 pr-4 font-medium">
                        Total
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-medium tabular-nums">{euro(total)}</td>
                      {steward ? <td /> : null}
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </Section>
        );
      })}

      {steward ? (
        <Section title="Add a budget line" className="pt-0">
          <Card>
            <ActionForm action={saveBudgetLine} submitLabel="Add line">
              <LineFields />
            </ActionForm>
          </Card>
        </Section>
      ) : (
        <Section className="pt-0">
          <p className="text-sm text-ivory-mute">Stewards maintain the budget. Questions or better numbers? Raise them in the partners & funding workstream.</p>
        </Section>
      )}
    </main>
  );
}
