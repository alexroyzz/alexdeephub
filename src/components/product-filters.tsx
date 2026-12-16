import Link from "next/link";
import { Search } from "@/components/icons";
import type { Category } from "@/db/schema";

export type CatalogueQuery = {
  q?: string;
  category?: string;
  sort?: string;
};

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest arrivals" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

export function ProductFilters({
  categories,
  activeCategory,
  query,
  resultCount,
  basePath = "/products",
  autoFocus = false,
}: {
  categories: Category[];
  activeCategory?: string;
  query: CatalogueQuery;
  resultCount: number;
  basePath?: string;
  autoFocus?: boolean;
}) {
  const isCollection = basePath.startsWith("/collections/");

  const chipHref = (slug?: string) => {
    const params = new URLSearchParams();
    if (!isCollection && slug) params.set("category", slug);
    if (query.q) params.set("q", query.q);
    if (query.sort && query.sort !== "featured") params.set("sort", query.sort);
    const search = params.toString();

    const path = isCollection
      ? slug
        ? `/collections/${slug}`
        : "/products"
      : basePath;
    return search ? `${path}?${search}` : path;
  };

  return (
    <div className="border-y border-line py-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" aria-label="Filter by collection">
          <Link
            href={chipHref()}
            aria-current={!activeCategory ? "page" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              !activeCategory
                ? "border-ink bg-ink text-paper"
                : "border-line text-smoke hover:border-ink hover:text-ink"
            }`}
          >
            All covers
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={chipHref(category.slug)}
              aria-current={activeCategory === category.slug ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeCategory === category.slug
                  ? "border-ink bg-ink text-paper"
                  : "border-line text-smoke hover:border-ink hover:text-ink"
              }`}
            >
              {category.deviceModel}
            </Link>
          ))}
        </div>

        <form action={basePath} method="get" className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="catalogue-search" className="sr-only">
            Search covers
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mist" />
            <input
              id="catalogue-search"
              name="q"
              type="search"
              defaultValue={query.q ?? ""}
              autoFocus={autoFocus}
              placeholder="Search iPhone model, leather, silicone, finish…"
              className="field h-10 w-full pl-9 text-sm sm:w-60"
            />
          </div>
          {!isCollection && activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
          <label htmlFor="catalogue-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="catalogue-sort"
            name="sort"
            defaultValue={query.sort ?? "featured"}
            className="field h-10 w-full text-sm sm:w-40"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" data-analytics="search" className="btn btn-primary btn-sm h-10">
            Apply
          </button>
        </form>
      </div>

      <p className="mt-4 text-xs text-mist" aria-live="polite">
        {resultCount} {resultCount === 1 ? "cover" : "covers"}
        {query.q ? ` matching “${query.q}”` : ""}
        {query.category ? ` in ${categories.find((c) => c.slug === query.category)?.deviceModel ?? query.category}` : ""}
      </p>
    </div>
  );
}
