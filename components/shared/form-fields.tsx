"use client";

import { ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { useId, useState } from "react";
import { type Control, Controller, type ControllerRenderProps, type FieldPath, type FieldValues } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DateInput, TimeInput } from "./date-input";
import { Icon } from "./icon";

/** shadcn fields connected to React Hook Form: label, hint, and the message of the Zod rule that failed. */
export type FormFieldProps<In extends FieldValues, Out> = {
  control: Control<In, unknown, Out>;
  name: FieldPath<In>;
  label: React.ReactNode;
  hint?: React.ReactNode;
  id?: string;
  className?: string;
};
type Wired<In extends FieldValues, Name extends FieldPath<In>> = ControllerRenderProps<In, Name> & { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

export function FormField<In extends FieldValues, Out, Name extends FieldPath<In>>({ control, name, label, hint, id: given, className, children }: Omit<FormFieldProps<In, Out>, "name"> & { name: Name; children: (field: Wired<In, Name>) => React.ReactNode }) {
  const auto = useId();
  const id = given ?? auto;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { invalid, error } }) => (
        <Field data-invalid={invalid || undefined} className={className}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {children({ ...field, id, "aria-invalid": invalid, "aria-describedby": invalid ? `${id}-error` : hint ? `${id}-hint` : undefined })}
          {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
          {invalid && <FieldError id={`${id}-error`} errors={[error]} />}
        </Field>
      )}
    />
  );
}

type InputProps = Omit<React.ComponentProps<typeof Input>, "name" | "id" | "value" | "defaultValue" | "onChange" | "form">;
/** A password box with a button to show or hide what was typed. */
function PasswordInput({ type: _, ...props }: React.ComponentProps<typeof InputGroupInput>) {
  const [shown, setShown] = useState(false);
  return (
    <InputGroup>
      <InputGroupInput {...props} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="icon-sm" aria-label="Show password" aria-pressed={shown} onClick={() => setShown(!shown)}>
          <Icon icon={shown ? ViewOffSlashIcon : ViewIcon} className="size-4.5" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

/** `onEdit` also tells what the text was before, for fields that follow another one. */
export function InputField<In extends FieldValues, Out>({ control, name, label, hint, id, className, onEdit, ...props }: FormFieldProps<In, Out> & InputProps & { onEdit?: (value: string, before: string) => void }) {
  return (
    <FormField control={control} name={name} label={label} hint={hint} id={id} className={className}>
      {(field) => {
        const Box = props.type === "password" ? PasswordInput : Input;
        return <Box {...props} {...field} value={field.value ?? ""} onChange={(e) => { onEdit?.(e.target.value, field.value ?? ""); field.onChange(e.target.value); }} />;
      }}
    </FormField>
  );
}

/** Keeps a real number in the form. `optional` saves an empty box as null. */
export function NumberField<In extends FieldValues, Out>({ control, name, label, hint, id, className, optional, ...props }: FormFieldProps<In, Out> & InputProps & { optional?: boolean }) {
  return (
    <FormField control={control} name={name} label={label} hint={hint} id={id} className={className}>
      {(field) => <Input type="number" inputMode="numeric" step={1} {...props} {...field} value={Number.isFinite(field.value) ? field.value : ""} onChange={(e) => field.onChange(e.target.value === "" && optional ? null : e.target.valueAsNumber)} />}
    </FormField>
  );
}

type TextareaProps = Omit<React.ComponentProps<typeof Textarea>, "name" | "id" | "value" | "defaultValue" | "onChange" | "form">;
export function TextareaField<In extends FieldValues, Out>({ control, name, label, hint, id, className, ...props }: FormFieldProps<In, Out> & TextareaProps) {
  return (
    <FormField control={control} name={name} label={label} hint={hint} id={id} className={className}>
      {(field) => <Textarea {...props} {...field} value={field.value ?? ""} />}
    </FormField>
  );
}

/** Pickers take the focus when they open, so these are checked when something is chosen, not when they are left. */
export function DateField<In extends FieldValues, Out>({ control, name, label, hint, id, className, disabledDays }: FormFieldProps<In, Out> & Pick<React.ComponentProps<typeof DateInput>, "disabledDays">) {
  return <FormField control={control} name={name} label={label} hint={hint} id={id} className={className}>{({ onBlur: _, ...field }) => <DateInput {...field} disabledDays={disabledDays} />}</FormField>;
}

export function TimeField<In extends FieldValues, Out>({ control, name, label, hint, id, className }: FormFieldProps<In, Out>) {
  return <FormField control={control} name={name} label={label} hint={hint} id={id} className={className}>{({ onBlur: _, ...field }) => <TimeInput {...field} value={field.value ?? ""} className="min-w-0 w-full" />}</FormField>;
}

export function SwitchField<In extends FieldValues, Out>({ control, name, label }: Pick<FormFieldProps<In, Out>, "control" | "name" | "label">) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal" className="justify-between">
          <FieldLabel htmlFor={id} className="font-normal">{label}</FieldLabel>
          <Switch id={id} ref={field.ref} checked={field.value === true} onCheckedChange={field.onChange} onBlur={field.onBlur} />
        </Field>
      )}
    />
  );
}
