"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from "@/components/ui/pagination";
import { Icon } from "./icon";
import { samePage } from "./transitions";

/** First, last, and the ones around the current page. 0 stands for a gap. */
function around(page: number, pages: number) {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  return shown.flatMap((p, i) => (i && p - shown[i - 1] > 1 ? [0, p] : [p]));
}
type Props = { page: number; pages: number } & ({ href: (page: number) => string; onChange?: never } | { onChange: (page: number) => void; href?: never });

/** shadcn pagination. With `href` the pages are real links, which search engines can follow. */
export function Pager({ page, pages, href, onChange }: Props) {
  if (pages <= 1) return null;
  const step = (to: number, label: string, content: React.ReactNode, current = false) => {
    const off = to < 1 || to > pages;
    const look = { variant: current ? "outline" : "ghost", size: "icon-pill" } as const;
    if (off) return <Button {...look} disabled aria-label={label}>{content}</Button>;
    return href
      ? <Link href={href(to)} transitionTypes={samePage} aria-label={label} aria-current={current ? "page" : undefined} className={buttonVariants(look)}>{content}</Link>
      : <Button {...look} type="button" aria-label={label} aria-current={current ? "page" : undefined} onClick={() => onChange(to)}>{content}</Button>;
  };
  return (
    <Pagination className="mt-10">
      <PaginationContent className="gap-1">
        <PaginationItem>{step(page - 1, "Previous page", <Icon icon={ArrowLeft01Icon} />)}</PaginationItem>
        {around(page, pages).map((p, i) => <PaginationItem key={p || `gap-${i}`}>{p ? step(p, `Page ${p}`, p, p === page) : <PaginationEllipsis />}</PaginationItem>)}
        <PaginationItem>{step(page + 1, "Next page", <Icon icon={ArrowRight01Icon} />)}</PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
