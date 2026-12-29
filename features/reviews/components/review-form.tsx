"use client";

import { StarIcon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { Controller } from "react-hook-form";
import { InputField, TextareaField } from "@/components/shared/form-fields";
import { Icon } from "@/components/shared/icon";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { useSendReview } from "../hooks/use-reviews";
import { reviewBody } from "../schemas";

export function ReviewForm({ productId }: { productId: string | null }) {
  const { control, handleSubmit } = useZodForm(reviewBody, { name: "", rating: 5, body: "", productId });
  const send = useSendReview();
  if (send.isSuccess) {
    return <p role="status" className="self-start rounded-2xl bg-primary p-6">Thank you! Your review will appear here once we have read it.</p>;
  }
  return (
    <form noValidate onSubmit={handleSubmit((values) => send.mutate(values), showProblem)} className="self-start rounded-2xl bg-muted p-6">
      <FieldGroup>
        <Controller
          control={control}
          name="rating"
          render={({ field, fieldState: { error } }) => (
            <FieldSet className="gap-1">
              <FieldLegend className="mb-0 text-sm font-normal">Your rating</FieldLegend>
              <ToggleGroup aria-label="Your rating" value={[String(field.value)]} onValueChange={(v) => v[0] && field.onChange(Number(v[0]))} spacing={0}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <ToggleGroupItem key={n} value={String(n)} aria-label={`${n} out of 5`} className="size-10 bg-transparent! p-0">
                    <Icon icon={StarIcon} className={cn("size-6!", n <= field.value ? "fill-foreground" : "text-soft")} />
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldError errors={[error]} />
            </FieldSet>
          )}
        />
        <InputField control={control} name="name" id="review-name" label="Name" autoComplete="given-name" />
        <TextareaField control={control} name="body" id="review-body" label="Review" rows={4} />
        {send.error && <FieldError>{send.error.message}</FieldError>}
        <Button type="submit" size="pill" disabled={send.isPending} className="self-start">{send.isPending ? "Sending" : "Send review"}</Button>
      </FieldGroup>
    </form>
  );
}
