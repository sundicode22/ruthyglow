"use client";

import { SentIcon } from "@hugeicons/core-free-icons";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { Icon } from "@/components/shared/icon";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useZodForm } from "@/hooks/use-zod-form";
import { useSubscribe } from "../hooks/use-messages";
import { subscribeBody } from "../schemas";

export function SubscribeForm() {
  const errorId = useId();
  const { control, handleSubmit, reset } = useZodForm(subscribeBody, { email: "" });
  const subscribe = useSubscribe();
  return (
    <form noValidate onSubmit={handleSubmit(({ email }) => subscribe.mutate(email, { onSuccess: () => reset() }))}>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState: { invalid, error } }) => (
          <Field data-invalid={invalid || undefined}>
            <div className="relative">
              <Input {...field} type="email" autoComplete="email" aria-label="Email" aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined} placeholder="Email" className="rounded-full! border-transparent pr-12!" />
              <Button type="submit" size="icon-pill" aria-label="Subscribe" disabled={subscribe.isPending} className="absolute top-1 right-1 size-9 bg-panel-deep">
                <Icon icon={SentIcon} className="size-4!" />
              </Button>
            </div>
            {invalid && <FieldError id={errorId} errors={[error]} />}
          </Field>
        )}
      />
    </form>
  );
}
