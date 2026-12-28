import { LegalPage } from "./LegalPage";

export function PrivacyPage(props: Parameters<typeof LegalPage>[0]) {
  return <LegalPage {...props} />;
}
