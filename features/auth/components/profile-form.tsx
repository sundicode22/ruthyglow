"use client";

import { InputField } from "@/components/shared/form-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { useChangePassword, useSetPassword, useUpdateProfile } from "../hooks/use-auth";
import { newPasswordSchema, passwordSchema, profileSchema } from "../schemas";

export function ProfileForm({ email, hasPassword, ...details }: { name: string; phone: string; email: string; hasPassword: boolean }) {
  const profile = useZodForm(profileSchema, details);
  const update = useUpdateProfile();
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <form noValidate onSubmit={profile.handleSubmit(({ name, phone }) => update.mutate({ name, phone: phone ?? "" }), showProblem)}>
        <FieldGroup>
          <h2 className="text-2xl tracking-tight">Your details</h2>
          <InputField control={profile.control} name="name" id="name" label="Full name" autoComplete="name" />
          <InputField control={profile.control} name="phone" id="phone" label="WhatsApp number" type="tel" autoComplete="tel" />
          <Field><FieldLabel htmlFor="email">Email</FieldLabel><Input id="email" value={email} disabled readOnly /></Field>
          <Button type="submit" size="pill" className="self-start" disabled={update.isPending}>Save details</Button>
        </FieldGroup>
      </form>
      {hasPassword ? <ChangePassword /> : <AddPassword />}
    </div>
  );
}

function ChangePassword() {
  const password = useZodForm(passwordSchema, { currentPassword: "", newPassword: "" });
  const change = useChangePassword();
  return (
    <form noValidate onSubmit={password.handleSubmit((values) => change.mutate(values, { onSuccess: () => password.reset() }), showProblem)}>
      <FieldGroup>
        <h2 className="text-2xl tracking-tight">Password</h2>
        <InputField control={password.control} name="currentPassword" id="current" label="Current password" type="password" autoComplete="current-password" />
        <InputField control={password.control} name="newPassword" id="next" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." />
        <Button type="submit" size="pill" className="self-start" disabled={change.isPending}>Change password</Button>
      </FieldGroup>
    </form>
  );
}

/** For people who signed up with a code or with Google. */
function AddPassword() {
  const { control, handleSubmit } = useZodForm(newPasswordSchema, { newPassword: "" });
  const add = useSetPassword();
  return (
    <form noValidate onSubmit={handleSubmit(({ newPassword }) => add.mutate(newPassword), showProblem)}>
      <FieldGroup>
        <h2 className="text-2xl tracking-tight">Password (optional)</h2>
        <InputField control={control} name="newPassword" id="next" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters. You can keep signing in without one." />
        <Button type="submit" size="pill" className="self-start" disabled={add.isPending}>Add password</Button>
      </FieldGroup>
    </form>
  );
}
