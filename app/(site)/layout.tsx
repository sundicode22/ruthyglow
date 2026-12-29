import { Suspense } from "react";
import { Announcement } from "@/features/content/components/announcement";
import { PageTransition } from "@/components/shared/transitions";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { PageTracker } from "@/features/analytics/components/page-tracker";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site mx-auto flex min-h-dvh max-w-[1320px] flex-col">
      <a href="#main" className="sr-only z-50 rounded-full bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <Announcement />
      <Header />
      <main id="main" className="flex flex-1 flex-col"><PageTransition>{children}</PageTransition></main>
      <Footer />
      <Suspense><PageTracker /></Suspense>
    </div>
  );
}
