import { Skeleton } from "@/components/ui/skeleton";
import { Section } from "./section";

export const PageSkeleton = () => (
  <Section aria-busy className="min-h-[70vh]">
    <Skeleton className="mb-8 h-5 w-48" />
    <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
      <Skeleton className="aspect-square rounded-2xl" />
      <div className="space-y-4 self-center">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-10 w-40 rounded-full" />
      </div>
    </div>
  </Section>
);
