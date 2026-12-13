import { formatCurrency, formatDate } from "@/lib/format";
import type { PaymentRecord, SubscriptionPlan } from "@/types/domain";
import { historyPlanName } from "../utils";

const head =
  "bg-brand-50 px-4 py-3 text-left font-onest text-[12px] leading-[1.2] font-light whitespace-nowrap text-ink first:rounded-tl-[8px] last:rounded-tr-[8px] sm:px-6";
const cell =
  "border-t border-[#e6e7e6] px-4 py-4 font-onest text-[14px] leading-[1.2] font-light whitespace-nowrap text-muted-text sm:px-6";

const statusLabel: Record<string, string> = {
  completed: "Paid",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

function statusText(record: PaymentRecord) {
  const base = statusLabel[record.status] ?? record.status;
  if (record.status !== "completed" || !record.expiresAt) return base;
  return new Date(record.expiresAt).getTime() > Date.now()
    ? `${base} · expires ${formatDate(record.expiresAt)}`
    : `${base} · expired ${formatDate(record.expiresAt)}`;
}

/** Every payment on the account (`GET /payment/me/history`). */
export function BillingHistory({
  records,
  plans,
}: {
  records: PaymentRecord[];
  plans: SubscriptionPlan[] | undefined;
}) {
  return (
    <section
      aria-labelledby="billing-history-title"
      className="flex flex-col gap-4 rounded-[12px] bg-white p-4 sm:p-5"
    >
      <h2
        id="billing-history-title"
        className="font-onest text-[20px] leading-[1.2] font-medium text-ink"
      >
        Billing history
      </h2>
      {records.length ? (
        <div className="overflow-x-auto rounded-[8px] border border-[#e6e7e6]">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th scope="col" className={head}>
                  Date
                </th>
                <th scope="col" className={head}>
                  Plan
                </th>
                <th scope="col" className={head}>
                  Amount
                </th>
                <th scope="col" className={head}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record._id}>
                  <td className={cell}>{formatDate(record.createdAt)}</td>
                  <td className={`${cell} font-normal text-[#102a2b]`}>
                    {historyPlanName(record, plans)}
                  </td>
                  <td className={cell}>{formatCurrency(record.amount)}</td>
                  <td className={cell}>{statusText(record)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="font-onest text-[14px] leading-[1.5] font-light text-grey-200">
          No payments yet. Your plan purchases appear here.
        </p>
      )}
    </section>
  );
}
