import type { Metadata } from "next";
import { connectDb } from "@/db";
import { ContactInquiry } from "@/models";
import { setInquiryStatus } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inquiries — Admin",
  robots: { index: false, follow: false, nocache: true },
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default async function AdminInquiriesPage() {
  await connectDb();
  const inquiries = await ContactInquiry.find().sort({ createdAt: -1 }).limit(200).lean();

  return (
    <div>
      <p className="eyebrow">Admin / Messages</p>
      <h1 className="display-3 mt-2">Contact inquiries</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-smoke">
        Messages submitted through the public contact form. Mark a message handled once you have
        replied; no records are deleted from this view.
      </p>

      {inquiries.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-line bg-bone px-6 py-12 text-center text-sm text-smoke">
          No inquiries yet.
        </p>
      ) : (
        <div className="mt-8 space-y-4">
          {inquiries.map((inquiry: any) => (
            <article key={String(inquiry._id)} className="rounded-2xl border border-line bg-paper p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-medium">{String(inquiry.subject)}</h2>
                  <p className="mt-1 text-xs text-mist">
                    {String(inquiry.name)} · {String(inquiry.email)} ·{" "}
                    {dateFormatter.format(new Date(inquiry.createdAt))}
                  </p>
                </div>
                <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase text-smoke">
                  {String(inquiry.status)}
                </span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-graphite">
                {String(inquiry.message)}
              </p>
              <form action={setInquiryStatus} className="mt-5 flex items-center gap-2">
                <input type="hidden" name="id" value={String(inquiry._id)} />
                <input type="hidden" name="status" value={inquiry.status === "new" ? "handled" : "new"} />
                <button type="submit" className="btn btn-secondary btn-sm">
                  Mark as {inquiry.status === "new" ? "handled" : "new"}
                </button>
              </form>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
