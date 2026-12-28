import { LegalPage } from "./LegalPage";

export function CookiesPage(props: Parameters<typeof LegalPage>[0]) {
  return <LegalPage {...props} />;
}
