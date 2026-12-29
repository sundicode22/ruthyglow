"use client";

import { useState } from "react";
import { AccountList, AccountRow } from "@/components/site/account-list";
import { LinkButton } from "@/components/site/link-button";
import { formatDateTime } from "@/lib/format";
import { useMyBookings } from "../hooks/use-bookings";

/** With `latest`, only that many and no pages. */
export function MyBookings({ latest }: { latest?: number }) {
  const [page, setPage] = useState(1);
  const query = useMyBookings({ page, limit: latest ?? 10 });
  return (
    <AccountList query={query} data={query.data} onPage={latest ? undefined : setPage} empty="You have no bookings yet." action={<LinkButton href="/book">Book a visit</LinkButton>}>
      {(b) => <AccountRow key={b.id} href={`/booking/${b.ref}`} title={b.serviceName} text={`${b.ref}, ${formatDateTime(b.startsAt)}`} status={b.status} price={b.price} />}
    </AccountList>
  );
}
