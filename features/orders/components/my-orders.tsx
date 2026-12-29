"use client";

import { useState } from "react";
import { AccountList, AccountRow } from "@/components/site/account-list";
import { LinkButton } from "@/components/site/link-button";
import { formatDate } from "@/lib/format";
import { useMyOrders } from "../hooks/use-orders";

/** With `latest`, only that many and no pages. */
export function MyOrders({ latest }: { latest?: number }) {
  const [page, setPage] = useState(1);
  const query = useMyOrders({ page, limit: latest ?? 10 });
  return (
    <AccountList query={query} data={query.data} onPage={latest ? undefined : setPage} empty="You have not ordered yet." action={<LinkButton href="/shop">Shop nails</LinkButton>}>
      {(o) => <AccountRow key={o.id} href={`/order/${o.ref}`} title={o.items.map((i) => i.name).join(", ")} text={`${o.ref}, ${formatDate(o.createdAt)}`} status={o.status} price={o.total} />}
    </AccountList>
  );
}
