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

type TagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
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

/**
 * Loads configured vendor tags once, and only on the production build.
 * The build mode is read from the document the Worker stamps, not from a
 * compile-time comparison. Next inlines NEXT_PUBLIC_BUILD_ENV and drops the
 * whole effect when that comparison is false in the preview compile, which is
 * the bundle production pages also serve.
 */
export function AnalyticsTags() {
  useEffect(() => {
    const mode = document.documentElement.getAttribute("data-shipsite-build");
    if (mode !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTagsConfig }).analyticsTags;
    if (!tags) return;

    const win = window as TagWindow;
    const ga4 = typeof tags.ga4 === "string" ? tags.ga4.trim() : "";
    if (ga4) {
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
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    const clarity = typeof tags.clarity === "string" ? tags.clarity.trim() : "";
    if (clarity) {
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
