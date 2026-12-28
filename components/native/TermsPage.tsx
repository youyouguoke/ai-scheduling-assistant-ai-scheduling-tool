import { LegalPage } from "./LegalPage";

export function TermsPage(props: Parameters<typeof LegalPage>[0]) {
  return <LegalPage {...props} />;
}
