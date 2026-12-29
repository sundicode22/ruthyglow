"use client";

import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { PhotoField } from "./photo-field";

type Props<In extends FieldValues, Out> = { control: Control<In, unknown, Out>; name: FieldPath<In>; label?: string };

/** One photo in a form, kept as its address. `optional` lets it be removed, which saves null. */
export function FormPhoto<In extends FieldValues, Out>({ control, name, label, optional }: Props<In, Out> & { optional?: boolean }) {
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <PhotoField label={label} optional={optional} value={field.value ? [String(field.value)] : []} onChange={(v) => field.onChange(v[0] ?? (optional ? null : ""))} error={fieldState.error?.message} />
    )} />
  );
}

/** Several photos in a form, in order. */
export function FormPhotos<In extends FieldValues, Out>({ control, name, label, max }: Props<In, Out> & { max: number }) {
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <PhotoField label={label} max={max} value={field.value} onChange={field.onChange} error={fieldState.error?.message ?? fieldState.error?.root?.message} />
    )} />
  );
}
