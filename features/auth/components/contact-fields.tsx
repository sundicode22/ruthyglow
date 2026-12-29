"use client";

import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { InputField } from "@/components/shared/form-fields";

type Contact = FieldValues & { name: string; phone: string; email: string | null };

/** The contact part of the checkout and booking forms. */
export function ContactFields<In extends Contact, Out>({ control }: { control: Control<In, unknown, Out> }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <InputField control={control} name={"name" as FieldPath<In>} id="name" label="Full name" autoComplete="name" />
      <InputField control={control} name={"phone" as FieldPath<In>} id="phone" label="Phone number" type="tel" autoComplete="tel" />
      <InputField control={control} name={"email" as FieldPath<In>} id="email" label="Email (optional)" type="email" autoComplete="email" className="sm:col-span-2" hint="We send your receipt here. You can also open it on this site." />
    </div>
  );
}
