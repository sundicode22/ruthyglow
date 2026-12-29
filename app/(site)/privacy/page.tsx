import { PolicyPage, policyMeta } from "@/features/content/components/prose-page";

export const generateMetadata = () => policyMeta("privacyPage", "/privacy");

export default function Page() {
  return <PolicyPage contentKey="privacyPage" path="/privacy" />;
}
