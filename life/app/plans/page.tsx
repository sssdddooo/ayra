import { PrivacyGate } from "@/components/privacy";
import { PlansView } from "./plans-view";

export const metadata = { title: "Планы — ayra" };

export default function Page() {
  return <PrivacyGate><PlansView /></PrivacyGate>;
}
