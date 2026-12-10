import { asRef, formatCents, formatDate, fullName } from "@/lib/format";
import type { Engagement } from "@/types/domain";

const head =
  "bg-brand-50 px-4 py-3 text-left font-onest text-[12px] leading-[1.2] font-light whitespace-nowrap text-ink first:rounded-tl-[8px] last:rounded-tr-[8px] sm:px-6";
const cell =
  "border-t border-[#e6e7e6] px-4 py-4 font-onest text-[14px] leading-[1.2] font-light whitespace-nowrap text-muted-text sm:px-6";

/** Platform fees already paid (engagements with paymentStatus "paid"). */
export function PaymentHistory({ engagements }: { engagements: Engagement[] }) {
  return (
    <section
      aria-labelledby="payment-history-title"
      className="flex flex-col gap-4 rounded-[12px] bg-white p-4 sm:p-5"
    >
      <h2
        id="payment-history-title"
        className="font-onest text-[20px] leading-[1.2] font-medium text-ink"
      >
        Payment history
      </h2>
      {engagements.length ? (
        <div className="overflow-x-auto rounded-[8px] border border-[#e6e7e6]">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th scope="col" className={head}>Project</th>
                <th scope="col" className={head}>Bookkeeper</th>
                <th scope="col" className={head}>Fee paid</th>
                <th scope="col" className={head}>Paid on</th>
              </tr>
            </thead>
            <tbody>
              {engagements.map((engagement) => (
                <tr key={engagement._id}>
                  <td className={`${cell} font-normal text-[#102a2b]`}>
                    <span className="block max-w-[280px] truncate">
                      {engagement.projectTitle || "Untitled contract"}
                    </span>
                  </td>
                  <td className={cell}>
                    {fullName(asRef(engagement.bookkeeperId), "Bookkeeper")}
                  </td>
                  <td className={cell}>
                    {formatCents(engagement.platformFeeCents, engagement.currency)}
                  </td>
                  <td className={cell}>{formatDate(engagement.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="font-onest text-[14px] leading-[1.5] font-light text-grey-200">
          No payments yet. Paid platform fees appear here.
        </p>
      )}
    </section>
  );
}
