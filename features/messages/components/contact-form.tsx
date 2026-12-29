"use client";

import { InputField, TextareaField } from "@/components/shared/form-fields";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { useSendMessage } from "../hooks/use-messages";
import { messageBody } from "../schemas";

export function ContactForm() {
  const { control, handleSubmit } = useZodForm(messageBody, { name: "", phone: "", email: "", message: "" });
  const send = useSendMessage();
  if (send.isSuccess) return <p role="status" className="self-start rounded-2xl bg-primary p-6 text-lg">Thank you. Your message is with us and we will reply soon.</p>;
  return (
    <form noValidate onSubmit={handleSubmit((values) => send.mutate(values), showProblem)}>
      <FieldGroup>
        <InputField control={control} name="name" id="c-name" label="Name" autoComplete="name" />
        <InputField control={control} name="phone" id="c-phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" />
        <InputField control={control} name="email" id="c-email" label="Email" type="email" autoComplete="email" />
        <TextareaField control={control} name="message" id="c-message" label="Message" rows={5} />
        {send.error && <FieldError>{send.error.message}</FieldError>}
        <Button type="submit" size="pill" disabled={send.isPending} className="self-start">{send.isPending ? "Sending" : "Send message"}</Button>
      </FieldGroup>
    </form>
  );
}
