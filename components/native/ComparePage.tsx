import { Faq, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DataTable } from "./DataTable";
import type { NativeRouteProps } from "./registry";

/** Compare: how a pasted-week planner differs from calendar apps, shown as one table and then point by point. */
export function ComparePage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="page-head">
          <h1 className="text-display">{content.h1}</h1>
          <p className="page-lede">{inline(content.heroText)}</p>
          <div className="page-ctas">
            <a className="ss-secondary" href="/#tool">Plan a week</a>
            <a className="ss-quiet-link" href="/methodology/">Read the method</a>
          </div>
        </div>
        {(content.sections ?? []).map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? inline(section.body) : null}
            {section.table ? <DataTable table={section.table} /> : null}
            {section.items?.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                {inline(item.body)}
              </div>
            ))}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Questions">
            <Faq items={content.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
          </Section>
        ) : null}
        <div className="page-close">
          <a className="ss-secondary" href="/#tool">Plan a week now</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
