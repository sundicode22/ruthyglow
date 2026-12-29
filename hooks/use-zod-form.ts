"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { BaseSyntheticEvent } from "react";
import { type DefaultValues, type FieldErrors, type FieldValues, type Path, type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

/** React Hook Form with the rules of a Zod schema. Fields are checked when left, then on every change. */
export function useZodForm<In extends FieldValues, Out extends FieldValues>(schema: z.ZodType<Out, In>, defaultValues: DefaultValues<In>) {
  return useForm<In, unknown, Out>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues });
}

/** Second argument of `handleSubmit`: brings the first problem into view, also for fields that cannot take focus. */
export function showProblem(_errors: FieldErrors, event?: BaseSyntheticEvent) {
  const form = event?.target as HTMLElement | undefined;
  requestAnimationFrame(() => form?.querySelector("[data-invalid=true]")?.scrollIntoView({ block: "center", behavior: "smooth" }));
}

/**
 * Checks some of the fields, for forms with steps. Fields that fail count as visited, so their message goes away
 * while the person corrects them. Otherwise it would go when they press the button, which then moves away from the click.
 */
export async function checkFields<In extends FieldValues, Out>({ trigger, getValues, setValue }: Pick<UseFormReturn<In, unknown, Out>, "trigger" | "getValues" | "setValue">, fields: readonly Path<In>[]) {
  const fine = await trigger(fields, { shouldFocus: true });
  if (!fine) for (const field of fields) setValue(field, getValues(field), { shouldTouch: true });
  return fine;
}
