"use client";

import { ArrowUpRight } from "@/components/icons";
import { safeMeeshoUrl } from "@/lib/url";

type BuyButtonProps = {
  href: string;
  productName: string;
  sku: string;
  price: number;
  className?: string;
  label?: string;
  unavailable?: boolean;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/**
 * The only outbound commerce action on the site: every purchase is completed on
 * the linked Meesho listing. We fire a lightweight analytics event so redirects
 * can be measured in GA4 without shipping a third-party SDK to the client.
 */
export function BuyButton({
  href,
  productName,
  sku,
  price,
  className = "btn btn-primary w-full",
  label = "Buy Now on Meesho",
  unavailable = false,
}: BuyButtonProps) {
  const trustedHref = safeMeeshoUrl(href);

  function handleClick() {
    if (typeof window === "undefined") return;
    try {
      window.dataLayer = window.dataLayer ?? [];
      window.dataLayer.push({
        event: "select_item",
        ecommerce: {
          currency: "INR",
          value: price,
          items: [{ item_name: productName, item_id: sku, price }],
        },
      });
      window.gtag?.("event", "meesho_redirect", {
        item_name: productName,
        item_id: sku,
        value: price,
        currency: "INR",
      });
    } catch (error) {
      console.warn("[analytics] Meesho event skipped", error);
    }
  }

  if (unavailable || !trustedHref) {
    return (
      <span className={`${className} pointer-events-none opacity-60`} aria-disabled="true">
        Currently unavailable
      </span>
    );
  }

  return (
    <a
      href={trustedHref}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={className}
      aria-label={`${label} — ${productName} (opens the Meesho listing in a new tab)`}
    >
      {label}
      <ArrowUpRight className="h-4 w-4" />
    </a>
  );
}
