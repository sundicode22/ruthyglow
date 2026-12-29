import { PolicyPage, policyMeta } from "@/features/content/components/prose-page";

export const generateMetadata = () => policyMeta("termsPage", "/terms");

export default function Page() {
  return <PolicyPage contentKey="termsPage" path="/terms" />;
}
