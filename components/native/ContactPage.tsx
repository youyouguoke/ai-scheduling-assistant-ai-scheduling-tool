import { Faq, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { ContactForm } from "../site/ContactForm";
import type { NativeRouteProps } from "./registry";

/** Contact: the form first, where the eye lands, then what to send and when a reply comes. */
export function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="content">
        <div className="page-head">
          <h1>{content.h1}</h1>
          <p className="page-lede">{inline(content.heroText)}</p>
        </div>
        <Section id="write" title="Write to us">
          <ContactForm strings={strings} />
        </Section>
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
      </main>
      <SiteFooter config={config} />
    </>
  );
}
