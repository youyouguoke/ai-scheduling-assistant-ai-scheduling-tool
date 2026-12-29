"use client";

import { useEffect } from "react";
import { siteConfig } from "../../lib/site-config";

type AnalyticsTagsConfig = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { domain?: string; src?: string };
};

function appendScript(src: string, attrs?: Record<string, string>): void {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  if (attrs) {
    for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

/** Loads configured vendor tags once, and only on the production build. */
export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTagsConfig }).analyticsTags;
    if (!tags) return;

    const ga4 = typeof tags.ga4 === "string" ? tags.ga4.trim() : "";
    if (ga4) {
      const win = window as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
      win.dataLayer = win.dataLayer || [];
      win.gtag = function gtag() {
        win.dataLayer?.push(arguments);
      };
      win.gtag("js", new Date());
      win.gtag("config", ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    const gtm = typeof tags.gtm === "string" ? tags.gtm.trim() : "";
    if (gtm) {
      const win = window as Window & { dataLayer?: unknown[] };
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    const clarity = typeof tags.clarity === "string" ? tags.clarity.trim() : "";
    if (clarity) {
      const win = window as Window & { clarity?: ((...args: unknown[]) => void) & { q?: unknown[] } };
      win.clarity = win.clarity || function clarityQueue() {
        (win.clarity!.q = win.clarity!.q || []).push(arguments);
      };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }

    const cloudflare = typeof tags.cloudflare === "string" ? tags.cloudflare.trim() : "";
    if (cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    const plausible = tags.plausible;
    const domain = typeof plausible?.domain === "string" ? plausible.domain.trim() : "";
    const src = typeof plausible?.src === "string" ? plausible.src.trim() : "";
    if (domain && src) {
      try {
        if (new URL(src).protocol === "https:") {
          appendScript(src, { defer: "", "data-domain": domain });
        }
      } catch {
        // Skip an invalid Plausible URL.
      }
    }
  }, []);

  return null;
}
