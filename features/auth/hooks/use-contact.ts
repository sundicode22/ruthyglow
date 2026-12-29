"use client";

import { useEffect, useEffectEvent } from "react";
import { useSession } from "./use-auth";

export const CONTACT_FIELDS = ["name", "phone", "email"] as const;

/** Offers the contact details of a signed-in person. The form decides what to do with each one. */
export function useSignedInContact(fill: (field: (typeof CONTACT_FIELDS)[number], value: string) => void) {
  const user = useSession().data?.user;
  const onUser = useEffectEvent((details: NonNullable<typeof user>) => {
    for (const field of CONTACT_FIELDS) if (details[field]) fill(field, details[field]);
  });
  useEffect(() => { if (user) onUser(user); }, [user]);
}
