import { Faq, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DataTable } from "./DataTable";
import type { NativeRouteProps } from "./registry";

/** A policy page: the page's title and statement, then its sections in the copy's order, and any table as a real table. */
export function LegalPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article className="legal-page">
          <h1>{content.h1}</h1>
          <p className="legal-lede">{inline(content.heroText)}</p>
          <p className="legal-small">
            Questions go to the <a href="/contact/">contact page</a>.
          </p>
          {(content.sections ?? []).map((section) => (
            <Section key={section.id} id={section.id} title={section.title}>
              {section.body ? inline(section.body) : null}
              {section.steps?.length ? (
                <ol className="rule-list">
                  {section.steps.map((item) => (
                    <li key={item.title}>
                      <strong>{item.title}</strong>{" "}
                      <span>{inline(item.body)}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.items?.map((item) => (
                <div key={item.title} className="legal-item">
                  <h3>{item.title}</h3>
                  {inline(item.body)}
                </div>
              ))}
              {section.table ? (
                <DataTable table={section.table} />
              ) : null}
            </Section>
          ))}
          {content.faq?.length ? (
            <Section id="faq" title="Questions">
              <Faq items={content.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
            </Section>
          ) : null}
          {content.ctas?.length ? (
            <div className="page-close">
              {content.ctas.map((cta) => (
                <a
                  key={cta.href}
                  className={cta.primary ? "ss-primary" : "ss-secondary"}
                  href={cta.href}
                >
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
