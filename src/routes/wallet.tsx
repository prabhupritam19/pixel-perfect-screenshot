import { createFileRoute } from "@tanstack/react-router";

import { Loading, PageHeader, Panel, Pill } from "@/components/skillswap-ui";
import { fmtDateTime } from "@/lib/skillswap/format";
import type { TxType } from "@/lib/skillswap/logic";
import { useSkillSwap } from "@/lib/skillswap/store";
import { cn } from "@/lib/utils";

const TITLE = "Credit Wallet – SkillSwap";
const DESCRIPTION = "Your time-credit balance and the full history of bookings, refunds and earnings.";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WalletPage,
});

const TONES: Record<TxType, "primary" | "violet" | "success" | "warning" | "muted"> = {
  "Starting credits": "muted",
  Booking: "primary",
  Refund: "warning",
  Earning: "success",
};

function WalletPage() {
  const { state, me, balance } = useSkillSwap();
  if (!state || !me) return <Loading />;

  let running = 0;
  const rows = state.transactions
    .filter((t) => t.memberId === me.id)
    .map((t, i) => ({ t, i }))
    .sort((a, b) => a.t.date - b.t.date || a.i - b.i)
    .map(({ t }) => {
      running += t.amount;
      return { ...t, running };
    })
    .reverse();
  const total = (type: TxType) =>
    rows.filter((r) => r.type === type).reduce((n, r) => n + Math.abs(r.amount), 0);
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

  return (
    <div>
      <PageHeader title="Credit Wallet" text={`${me.name}'s time credits and every movement in or out`} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <section className="rounded-2xl bg-brand-gradient p-5 text-primary-foreground shadow-card sm:col-span-2 lg:col-span-1">
          <p className="text-sm font-medium text-primary-foreground/85">Current balance</p>
          <p className="mt-1 text-4xl font-extrabold" data-testid="wallet-balance">{balance}</p>
          <p className="text-sm text-primary-foreground/85">credits</p>
        </section>
        {(["Booking", "Refund", "Earning"] as const).map((type) => (
          <Panel key={type}>
            <p className="text-sm font-medium text-muted-foreground">
              {type === "Booking" ? "Spent on bookings" : type === "Refund" ? "Refunded" : "Earned as mentor"}
            </p>
            <p className="mt-1 text-3xl font-extrabold">{total(type)}</p>
          </Panel>
        ))}
      </div>

      <Panel className="mt-5 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-5">
          <h2 className="font-bold">Transaction history</h2>
          <p className="text-xs text-muted-foreground">
            Balance = total of all {rows.length} transactions below
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Type</th>
                <th className="px-3 py-3 font-semibold">Related session</th>
                <th className="px-3 py-3 text-right font-semibold">Amount</th>
                <th className="px-5 py-3 text-right font-semibold">Balance after</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t" data-testid="tx-row">
                  <td className="whitespace-nowrap px-5 py-3">{fmtDateTime(r.date)}</td>
                  <td className="px-3 py-3"><Pill tone={TONES[r.type]}>{r.type}</Pill></td>
                  <td className="px-3 py-3">
                    {r.session ? (
                      <>
                        {r.session} <span className="font-mono text-xs text-muted-foreground">{r.bookingId}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Welcome credits for every member</span>
                    )}
                  </td>
                  <td className={cn("px-3 py-3 text-right font-bold", r.amount > 0 ? "text-success" : r.amount < 0 ? "text-destructive" : "")}>
                    {signed(r.amount)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold">{r.running}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
