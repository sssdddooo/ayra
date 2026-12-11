import { PrivacyGate } from "@/components/privacy";
import { AnalyticsView } from "./analytics-view";

export const metadata = { title: "Аналитика — ayra" };

export default function Page() {
  return <PrivacyGate><AnalyticsView /></PrivacyGate>;
}
