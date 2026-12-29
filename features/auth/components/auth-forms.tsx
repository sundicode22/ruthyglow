"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { FormField, InputField } from "@/components/shared/form-fields";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { useAuthOptions, useRequestReset, useResetPassword, useSendCode, useSignIn, useSignInWithCode } from "../hooks/use-auth";
import { codeSchema, emailSchema, forgotSchema, resetSchema, signInSchema } from "../schemas";
import { GoogleButton } from "./google-button";

/** Only paths on this site, so a link cannot send people somewhere else after sign-in. */
const safeNext = (value: string | null) => (value && /^\/(?![/\\])/.test(value) ? value : "/account");

type Props = { request: { isPending: boolean; error: Error | null }; onSubmit: React.ComponentProps<"form">["onSubmit"]; submit: string; busy: string; children: React.ReactNode; footer?: React.ReactNode };

function AuthForm({ request, onSubmit, submit, busy, children, footer }: Props) {
  return (
    <form noValidate onSubmit={onSubmit}>
      <FieldGroup>
        {children}
        {request.error && <FieldError>{request.error.message}</FieldError>}
        <Button type="submit" size="pill" disabled={request.isPending}>{request.isPending ? busy : submit}</Button>
        {footer && <p className="text-sm text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">{footer}</p>}
      </FieldGroup>
    </form>
  );
}

/** Google, or a code by email. Both also open an account for new people. The password is there for those who have one. */
export function SignInForm({ isNew = false }: { isNew?: boolean }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const options = useAuthOptions().data;
  const [usePassword, setUsePassword] = useState(false);
  // Without an email service, the password is the only other way in.
  const password = usePassword || options?.code === false;
  const other = isNew ? "sign-in" : "sign-up";
  return (
    <>
      {params.get("error") && <FieldError className="mb-5">Google sign-in did not work. Please try again, or use your email.</FieldError>}
      {options?.google && <GoogleButton next={next} />}
      {password ? <PasswordForm next={next} /> : <CodeForm next={next} isNew={isNew} />}
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        {options?.code !== false && !isNew && <Button type="button" variant="link" className="h-auto p-0 text-sm font-normal text-foreground underline underline-offset-4" onClick={() => setUsePassword(!usePassword)}>{usePassword ? "Use a code instead" : "Use a password instead"}</Button>}
        <span>{isNew ? "Already have an account?" : "New here?"} <Link href={`/${other}?next=${encodeURIComponent(next)}`} className="text-foreground underline underline-offset-4">{isNew ? "Sign in" : "Create an account"}</Link></span>
      </div>
    </>
  );
}

function CodeForm({ next, isNew }: { next: string; isNew: boolean }) {
  const send = useSendCode();
  const signIn = useSignInWithCode(next);
  const [email, setEmail] = useState<string | null>(null);
  const step1 = useZodForm(emailSchema, { email: "" });
  const step2 = useZodForm(codeSchema, { code: "" });

  if (email === null) {
    return (
      <AuthForm submit="Continue with email" busy="Sending your code" request={send} onSubmit={step1.handleSubmit((values) => send.mutate(values.email, { onSuccess: () => setEmail(values.email) }), showProblem)}>
        <InputField control={step1.control} name="email" id="email" label="Email" type="email" autoComplete="email" hint={isNew ? "That is all we need. You can add your name and phone number later." : "We send you a code. No password needed."} />
      </AuthForm>
    );
  }
  const enter = step2.handleSubmit(({ code }) => signIn.mutate({ email, otp: code }, { onError: () => step2.reset() }), showProblem);
  return (
    <AuthForm submit={isNew ? "Create account" : "Sign in"} busy="Checking" request={signIn} onSubmit={enter}
      footer={<span className="flex flex-wrap gap-x-4 gap-y-2">
        <Button type="button" variant="link" className="h-auto p-0 text-sm font-normal text-foreground underline underline-offset-4" disabled={send.isPending} onClick={() => send.mutate(email, { onSuccess: () => void toast.success("We sent a new code"), onError: (error) => void toast.error(error.message) })}>Send a new code</Button>
        <Button type="button" variant="link" className="h-auto p-0 text-sm font-normal text-foreground underline underline-offset-4" onClick={() => { setEmail(null); step2.reset(); signIn.reset(); }}>Use another email</Button>
      </span>}>
      <FormField control={step2.control} name="code" id="code" label="Your code" hint={<>We sent 6 numbers to {email}. They work for 10 minutes.</>}>
        {(field) => (
          <InputOTP {...field} maxLength={6} pattern={REGEXP_ONLY_DIGITS} inputMode="numeric" autoComplete="one-time-code" autoFocus disabled={signIn.isPending} onComplete={() => void enter()}>
            <InputOTPGroup className="gap-2">{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="size-11 rounded-xl! border text-lg" />)}</InputOTPGroup>
          </InputOTP>
        )}
      </FormField>
    </AuthForm>
  );
}

function PasswordForm({ next }: { next: string }) {
  const signIn = useSignIn(next);
  const { control, handleSubmit } = useZodForm(signInSchema, { email: "", password: "" });
  return (
    <AuthForm submit="Sign in" busy="Signing in" request={signIn} onSubmit={handleSubmit((values) => signIn.mutate(values), showProblem)}>
      <InputField control={control} name="email" id="email" label="Email" type="email" autoComplete="email" />
      <InputField control={control} name="password" id="password" label="Password" type="password" autoComplete="current-password" hint={<Link href="/forgot-password">Forgot your password?</Link>} />
    </AuthForm>
  );
}

export function ForgotForm() {
  const send = useRequestReset();
  const { control, handleSubmit } = useZodForm(forgotSchema, { email: "" });
  if (send.isSuccess) return <p role="status">If that email has an account, a link to choose a new password is on its way.</p>;
  return (
    <AuthForm submit="Send me a link" busy="Sending" request={send} onSubmit={handleSubmit(({ email }) => send.mutate(email), showProblem)} footer={<Link href="/sign-in">Back to sign in</Link>}>
      <InputField control={control} name="email" id="email" label="Email" type="email" autoComplete="email" />
    </AuthForm>
  );
}

export function ResetForm() {
  const reset = useResetPassword();
  const params = useSearchParams();
  const token = params.get("token");
  const { control, handleSubmit } = useZodForm(resetSchema, { newPassword: "" });
  if (!token || params.get("error")) return <p>This link has expired or was already used. <Link href="/forgot-password" className="underline underline-offset-4">Ask for a new one</Link>.</p>;
  return (
    <AuthForm submit="Save new password" busy="Saving" request={reset} onSubmit={handleSubmit(({ newPassword }) => reset.mutate({ newPassword, token }), showProblem)}>
      <InputField control={control} name="newPassword" id="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." />
    </AuthForm>
  );
}
