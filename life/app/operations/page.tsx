import { PrivacyGate } from "@/components/privacy";
import { OperationsView } from "./operations-view";

export const metadata = { title: "Операции — ayra" };

export default function Page() {
  return <PrivacyGate><OperationsView /></PrivacyGate>;
}
