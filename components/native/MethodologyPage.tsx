import { Faq, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DataTable } from "./DataTable";
import type { NativeRouteProps } from "./registry";

/** Methodology: the rules the planner follows, in the order it applies them, with a worked example per rule. */
export function MethodologyPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="page-head">
          <h1>{content.h1}</h1>
          <p className="page-lede">{inline(content.heroText)}</p>
        </div>
        {(content.sections ?? []).map((section, index) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? inline(section.body) : null}
            {section.items?.length ? (
              <ol className="rule-list">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}</strong>{" "}
                    <span>{inline(item.body)}</span>
                  </li>
                ))}
              </ol>
            ) : null}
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
            {section.table ? <DataTable table={section.table} /> : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Questions">
            <Faq items={content.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
          </Section>
        ) : null}
        <div className="page-close">
          <a className="ss-secondary" href="/#tool">Place tasks in a week</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
