import Image from "next/image";
import Link from "next/link";

export function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  tone = "bone",
  image,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  breadcrumbs: { name: string; href: string }[];
  tone?: "bone" | "paper";
  image?: { url: string; alt: string } | null;
}) {
  return (
    <section className={`hero-3d relative isolate overflow-hidden border-b border-line ${tone === "bone" ? "bg-bone" : "bg-paper"}`}>
      {image ? (
        <>
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes="100vw"
            className="hero-3d__image object-cover object-[60%_center] md:object-[70%_center] lg:object-center"
            preload
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-r from-bone/98 via-bone/90 to-bone/45 lg:from-bone/95 lg:via-bone/65 lg:to-transparent"
          />
        </>
      ) : null}
      <div className={`container-page relative z-10 py-12 lg:py-16 ${image ? "flex min-h-[26rem] items-center lg:min-h-[30rem] lg:max-h-[42rem]" : ""}`}>
        <div className={image ? "max-w-[18rem] sm:max-w-[22rem] md:max-w-[56%] lg:max-w-[50%]" : ""}>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.1em] uppercase text-mist">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <li key={crumb.href} className="flex items-center gap-2">
                    {isLast ? (
                      <span className="text-ink">{crumb.name}</span>
                    ) : (
                      <>
                        <Link href={crumb.href} className="hover:text-ink">
                          {crumb.name}
                        </Link>
                        <span aria-hidden>/</span>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
          <div className="mt-7 max-w-3xl">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="display-2 mt-3">{title}</h1>
            {description ? <p className="lede mt-4">{description}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
