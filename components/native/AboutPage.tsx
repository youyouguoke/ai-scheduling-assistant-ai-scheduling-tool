import { Faq, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import type { NativeRouteProps } from "./registry";

/** About: who builds the planner, why it plans one pasted week, and how to reach the people behind it. */
export function AboutPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="content">
        <div className="page-head">
          <h1>{content.h1}</h1>
          <p className="page-lede">{inline(content.heroText)}</p>
        </div>
        {(content.sections ?? []).map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? inline(section.body) : null}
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
          <a className="ss-button" href="/#tool">Plan a free week</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
