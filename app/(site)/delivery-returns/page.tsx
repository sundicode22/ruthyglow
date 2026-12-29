import { PolicyPage, policyMeta } from "@/features/content/components/prose-page";

export const generateMetadata = () => policyMeta("deliveryPage", "/delivery-returns");

export default function Page() {
  return <PolicyPage contentKey="deliveryPage" path="/delivery-returns" />;
}
