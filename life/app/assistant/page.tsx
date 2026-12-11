import { PrivacyGate } from "@/components/privacy";
import { AssistantView } from "./assistant-view";

export const metadata = { title: "Помощник — ayra" };

export default function Page() {
  return <PrivacyGate><AssistantView /></PrivacyGate>;
}
