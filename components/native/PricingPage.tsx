import { Faq, Plans, PlanCard, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { DataTable } from "./DataTable";
import type { NativeRouteProps } from "./registry";

/** Pricing: the plans side by side with a monthly / yearly switch, what each one really includes, and the method. */
export function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language ?? "en");
  const byId = new Map((content.sections ?? []).map((section) => [section.id, section]));
  const plans = byId.get("plans");
  const rest = (content.sections ?? []).filter((section) => section.id !== "plans");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="page-head">
          <h1 className="text-display">{content.h1}</h1>
          <p className="page-lede">{inline(content.heroText)}</p>
        </div>
        {plans ? (
          <Section id="plans" title={plans.title}>
            {content.lastUpdated ? (
              <p className="page-updated">
                Last updated{" "}
                <time dateTime={content.lastUpdated}>{content.lastUpdated}</time>
              </p>
            ) : null}
            {plans.body ? inline(plans.body) : null}
            <Plans periods={{ month: strings.priceMonthly, year: strings.priceYearly, label: "Billing period" }}>
              <PlanCard
                name="Free"
                price="$0"
                period={strings.perMonth}
                features={(plans.items ?? []).filter((i) => i.title === "Free").map((i) => i.body)}
                action={<a className="ss-quiet-link" href="/#tool">Plan a free week</a>}
              />
              <PlanCard
                featured
                name="Plus"
                billing="month"
                price="$9"
                period={strings.perMonth}
                terms={undefined}
                features={(plans.items ?? []).filter((i) => i.title === "Plus").map((i) => i.body)}
              />
              <PlanCard
                name="Plus"
                billing="year"
                price="$7.50"
                period={strings.perMonth}
                terms={`$90 ${strings.billedYearly}`}
                features={[]}
              />
              <PlanCard
                name="Studio"
                billing="month"
                price="$18"
                period={strings.perMonth}
                terms={undefined}
                features={(plans.items ?? []).filter((i) => i.title === "Studio").map((i) => i.body)}
              />
              <PlanCard
                name="Studio"
                billing="year"
                price="$15"
                period={strings.perMonth}
                terms={`$180 ${strings.billedYearly}`}
                features={[]}
              />
              <PlanCard
                name="14-Day Pass"
                price="$6"
                period="for 14 days"
                terms={undefined}
                features={(plans.items ?? []).filter((i) => i.title === "14-Day Pass").map((i) => i.body)}
              />
            </Plans>
            <p className="ss-hint">{strings.notConnected}</p>
          </Section>
        ) : null}
        {rest.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? inline(section.body) : null}
            {section.items?.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                {inline(item.body)}
              </div>
            ))}
            {section.table ? <DataTable table={section.table} /> : null}
            {section.id === "faq" && content.faq?.length ? (
              <Faq items={content.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
            ) : null}
          </Section>
        ))}
        <div className="page-close">
          <a className="ss-secondary" href="/#tool">Plan a free week</a>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
