import { Faq, HeroTool, Section, inline } from "../Layout";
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
      <main id="content">
        <WeekDesk strings={strings} />
        {(content.sections ?? []).map((section) =>
          section.id === "tool" ? (
            // The desk above already owns the #tool anchor; this section's copy
            // renders without a second id on the same page.
            <section key={section.id} className="ss-section tool-copy">
              <h2>{section.title}</h2>
              {section.body ? inline(section.body) : null}
            </section>
          ) : (
            <Section key={section.id} id={section.id} title={section.title}>
              {section.body ? inline(section.body) : null}
              {section.items?.map((item) => (
                <div key={item.title}>
                  <h3>{item.title}</h3>
                  {inline(item.body)}
                </div>
              ))}
            </Section>
          ),
        )}
        {content.faq?.length ? (
          <Section id="faq" title="Questions">
            <Faq items={content.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
