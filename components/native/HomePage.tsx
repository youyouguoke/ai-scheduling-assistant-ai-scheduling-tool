import { Closing, Faq, HeroTool, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { WeekDesk } from "./WeekDesk";

export function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  return (
    <>
      <a className="skip" href="#tool">{strings.skip}</a>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="tool" title={content.h1}>
          <p className="ss-lead" data-hero-hint="">{content.heroHint}</p>
          <WeekDesk strings={strings} />
        </HeroTool>
        {(content.sections ?? []).map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.id === "how-it-works" && content.lastUpdated ? (
              <p className="page-updated">
                Last updated{" "}
                <time dateTime={content.lastUpdated}>{content.lastUpdated}</time>
              </p>
            ) : null}
            {section.id === "how-it-works" ? (
              <img
                className="section-media"
                src="/images/week-strip.png"
                alt="A folded paper end in warm paper colour on navy."
                width={520}
                height={340}
              />
            ) : null}
            {section.body ? inline(section.body) : null}
            {section.items?.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                {inline(item.body)}
              </div>
            ))}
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
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Questions">
            <Faq items={content.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
          </Section>
        ) : null}

      <Closing
        id="start-planning"
        title={content.closingTitle}
        line={content.closingLine}
        action={<a className="ss-primary" href="#tool">{content.closingAction}</a>}
      />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
