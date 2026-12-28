"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountArea } from "../AccountArea";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";

type ChromeProps = { config: SiteConfig; currentPath?: string };

function current(pathname: string | null, href: string): boolean {
  const path = pathname || "/";
  if (href === "/") return path === "/";
  return path === href || path === href.replace(/\/$/, "");
}

function brand(config: SiteConfig) {
  return (
    <Link href="/" className="brand" aria-label={config.brandName}>
      {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} /> : null}
      <span>{config.brandName}</span>
    </Link>
  );
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const strings = uiStringsFor(config.language ?? "en");
  const pathname = usePathname() || currentPath || "/";
  const nav = config.nav ?? [];
  return (
    <header className="bar">
      {brand(config)}
      <nav className="nav" aria-label={strings.mainNav}>
        {nav.map((item) => (
          <Link key={item.href} href={item.href} aria-current={current(pathname, item.href) ? "page" : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>
      <details className="menu">
        <summary aria-label={strings.openMenu}>{strings.openMenu}</summary>
        <div className="menu-panel">
          {nav.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
          <AccountArea layout="list" />
        </div>
      </details>
      <div className="bar-account">
        <AccountArea />
      </div>
    </header>
  );
}

export function SiteFooter({ config }: ChromeProps) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="foot">
      <div className="foot-brand">{brand(config)}</div>
      <div className="foot-groups">
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p>{group.title}</p>
            {group.links.map((link) => (
              <Link key={link.href} href={link.href}>{link.label}</Link>
            ))}
          </nav>
        ))}
      </div>
      {config.footerNote ? <p className="foot-note">{config.footerNote}</p> : null}
    </footer>
  );
}
