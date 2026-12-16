import { trustIcons } from "@/components/icons";
import { trustPoints } from "@/lib/config";

export function TrustStrip({ tone = "bone" }: { tone?: "bone" | "paper" }) {
  return (
    <section
      aria-label="Why shop with Alexdeephub"
      className={`rounded-[1.5rem] border border-line ${tone === "bone" ? "bg-bone" : "bg-paper"} p-7 sm:p-10`}
    >
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {trustPoints.map((point) => {
          const Icon = trustIcons[point.icon];
          return (
            <div key={point.title}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-pine ring-1 ring-line">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-ink">{point.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-smoke">{point.body}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
