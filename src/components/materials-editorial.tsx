import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Leaf, Ruler, Shield } from "@/components/icons";

type EditorialImage = { url: string; alt: string } | null;

const standard = [
  { icon: Leaf, label: "Materials chosen for feel, finish and everyday wear" },
  { icon: Ruler, label: "Clear model compatibility and camera cutout details" },
  { icon: Shield, label: "Made in our own unit in Delhi, India — sold online only" },
];

export function MaterialsEditorial({ image }: { image: EditorialImage }) {
  return (
    <section className="border-y border-line bg-bone">
      <div
        className={`container-page grid items-center gap-12 py-16 lg:gap-20 lg:py-24 ${
          image ? "lg:grid-cols-2" : ""
        }`}
      >
        {image ? (
          <div className="hero-3d relative order-2 lg:order-1">
            <div className="hero-3d__surface relative aspect-4/5 overflow-hidden rounded-[1.75rem] border border-line bg-sand shadow-soft sm:aspect-16/11 lg:aspect-4/5">
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(max-width: 1023px) 100vw, 46vw"
                className="hero-3d__image object-cover"
              />
            </div>
            <div className="absolute -right-2 bottom-6 hidden max-w-[220px] rounded-2xl border border-line bg-paper p-4 shadow-soft sm:block">
              <p className="text-[10px] tracking-[0.18em] uppercase text-mist">Material note</p>
              <p className="mt-1.5 text-sm leading-snug text-ink">
                Check each product page for its exact material, finish and compatibility.
              </p>
            </div>
          </div>
        ) : null}

        <div className={image ? "order-1 lg:order-2" : ""}>
          <p className="eyebrow">The Alexdeephub standard</p>
          <h2 className="display-2 mt-4">
            Less choice. <span className="text-smoke">Much better choices.</span>
          </h2>
          <p className="lede mt-5">
            We do not stock a hundred look-alike covers. Each piece in the catalogue earns its
            place: honest materials, precise moulding and a finish that still looks considered
            after a year of daily use.
          </p>
          <ul className="mt-8 space-y-4">
            {standard.map((item) => (
              <li key={item.label} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-pine ring-1 ring-line">
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="text-sm leading-relaxed text-graphite">{item.label}</span>
              </li>
            ))}
          </ul>
          {image ? null : (
            <div className="mt-8 max-w-md rounded-2xl border border-line bg-paper p-4">
              <p className="text-[10px] tracking-[0.18em] uppercase text-mist">Material note</p>
              <p className="mt-1.5 text-sm leading-snug text-ink">
                Check each product page for its exact material, finish and compatibility.
              </p>
            </div>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/about" className="group inline-flex items-center gap-2 text-sm font-medium text-ink">
              <span className="border-b border-ink/30 pb-1 group-hover:border-ink">Our story</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/guides/iphone-cover-materials-guide"
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Materials &amp; protection guide
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
