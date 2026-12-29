"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { Pager } from "@/components/shared/pager";
import type { Page } from "@/lib/list";

type State = { isPending: boolean; error: Error | null; refetch: () => unknown };

export function AccountList<T>({ query, data, onPage, empty, action, children }: { query: State; data: Page<T> | undefined; onPage?: (page: number) => void; empty: string; action: React.ReactNode; children: (item: T) => React.ReactNode }) {
  if (query.isPending) return <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>;
  if (!data) return <Button size="pill" onClick={() => query.refetch()}>Could not load this. Try again</Button>;
  if (!data.items.length) return <div className="flex flex-col items-start gap-4 rounded-2xl bg-muted p-6"><p>{empty}</p>{action}</div>;
  return <><ul className="space-y-2">{data.items.map(children)}</ul>{onPage && <Pager page={data.page} pages={data.pages} onChange={onPage} />}</>;
}
export const AccountRow = ({ href, title, text, status, price }: { href: string; title: string; text: string; status: string; price: number }) => (
  <li>
    <Item variant="outline" render={<Link href={href} />} className="rounded-2xl p-5">
      <ItemContent><ItemTitle className="text-lg font-normal">{title}</ItemTitle><ItemDescription className="text-sm">{text}</ItemDescription></ItemContent>
      <ItemActions className="gap-4 text-base"><StatusBadge status={status} />{formatPrice(price)}</ItemActions>
    </Item>
  </li>
);
