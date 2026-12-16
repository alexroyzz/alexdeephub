import Image from "next/image";
import Link from "next/link";
import { BuyButton } from "@/components/buy-button";
import { discountPercent, formatPrice } from "@/lib/format";
import { optionalImageUrl } from "@/lib/image";
import type { ProductWithImages } from "@/lib/catalog";

type ProductCardProps = {
  product: ProductWithImages;
  priority?: boolean;
};

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const image = product.images[0];
  const imageUrl = optionalImageUrl(image?.url, "product");
  const discount = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.availability === "out_of_stock";

  return (
    <article className="group flex h-full flex-col">
      <div className="product-3d relative overflow-hidden rounded-[0.35rem] bg-bone">
        <Link
          href={`/products/${product.slug}`}
          className="product-3d__link relative block aspect-4/5"
          aria-label={`View ${product.name}`}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={image.alt || product.name}
              fill
              priority={priority}
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
              className="product-3d__image object-contain p-2"
            />
          ) : (
            <div
              className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-sand via-bone to-sand"
              aria-hidden
            >
              <span className="text-2xl font-medium tracking-[0.18em] text-mist uppercase">
                {initials(product.name)}
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
            {product.badge ? (
              <span className="rounded-full bg-paper/95 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase text-ink backdrop-blur">
                {product.badge}
              </span>
            ) : (
              <span aria-hidden />
            )}
            {discount ? (
              <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase text-paper">
                −{discount}%
              </span>
            ) : null}
          </div>
          {soldOut ? (
            <span className="absolute inset-x-3 bottom-3 rounded-full bg-paper/95 px-3 py-1.5 text-center text-[11px] font-medium text-ink backdrop-blur">
              Sold out
            </span>
          ) : null}
        </Link>
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[10px] font-medium tracking-[0.18em] uppercase text-mist">
          {product.category.deviceModel}
        </p>
        <h3 className="mt-1.5 text-[15px] leading-snug font-medium tracking-[-0.015em] text-ink">
          <Link href={`/products/${product.slug}`} className="hover:underline hover:underline-offset-4">
            {product.name}
          </Link>
        </h3>
        {product.shortDescription ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-smoke">
            {product.shortDescription}
          </p>
        ) : null}

        <div className="mt-auto flex items-baseline gap-2 pt-3.5">
          <span className="text-sm font-semibold text-ink">{formatPrice(product.price)}</span>
          {product.compareAtPrice ? (
            <span className="text-xs text-mist line-through">{formatPrice(product.compareAtPrice)}</span>
          ) : null}
        </div>

        <BuyButton
          href={product.meeshoUrl}
          productName={product.name}
          sku={product.sku}
          price={product.price}
          unavailable={soldOut}
          label={soldOut ? "Sold out" : "Buy Now"}
          className="btn btn-secondary btn-sm mt-3.5 w-full group-hover:border-ink group-hover:bg-ink group-hover:text-paper"
        />
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  priorityCount = 0,
}: {
  products: ProductWithImages[];
  priorityCount?: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < priorityCount} />
      ))}
    </div>
  );
}
