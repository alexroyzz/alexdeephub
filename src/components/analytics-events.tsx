"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

function track(event: string, params: Record<string, string | number>) {
  if (!GA_ID || typeof window === "undefined") return;
  try {
    window.dataLayer = window.dataLayer ?? [];
    window.dataLayer.push({ event, ...params });
    window.gtag?.("event", event, params);
  } catch (error) {
    console.warn("[analytics] event skipped", error);
  }
}

/** GA4 page views on App Router navigation plus privacy-friendly event hints. */
export function AnalyticsEvents() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firstRender = useRef(true);

  useEffect(() => {
    if (!GA_ID) return;
    const query = searchParams.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;

    if (firstRender.current) {
      firstRender.current = false;
    } else {
      window.dataLayer = window.dataLayer ?? [];
      window.gtag?.("config", GA_ID, { page_path: pagePath });
    }

    if (/^\/products\/[^/]+$/.test(pathname)) {
      track("product_view", { page_path: pagePath });
    }
    if (/^\/collections\/[^/]+$/.test(pathname)) {
      track("category_view", { page_path: pagePath });
    }
    if (pathname === "/products" && searchParams.get("q")) {
      track("search", { search_term: searchParams.get("q")?.slice(0, 80) ?? "" });
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    if (!GA_ID) return;

    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a");
      if (!link) return;

      const href = link.getAttribute("href") ?? "";
      const analytics = link.getAttribute("data-analytics");

      if (analytics === "contact" || href.startsWith("mailto:")) {
        track("contact_click", { method: href.startsWith("mailto:") ? "email" : "link" });
      }
      if (/instagram\.com|pinterest\.com/.test(href)) {
        track("social_click", { destination: href.includes("instagram") ? "instagram" : "pinterest" });
      }
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
