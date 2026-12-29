import { LinkButton } from "@/components/site/link-button";
import { Logo } from "@/components/site/logo";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1320px] flex-col">
      <div className="flex flex-1 flex-col justify-between px-4 py-6 sm:px-8">
        <Logo />
        <div>
          <h1 className="text-5xl leading-[1.12] tracking-tight sm:text-6xl">This page chipped off<span className="block text-soft">let us fix that</span></h1>
          <div className="mt-8 flex flex-wrap gap-2"><LinkButton href="/">Go home</LinkButton><LinkButton href="/shop" variant="ink">Shop nails</LinkButton></div>
        </div>
        <p className="text-sm text-muted-foreground">Error 404</p>
      </div>
    </main>
  );
}
