import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { RadioGroupItem } from "@/components/ui/radio-group";

/** shadcn choice card: a radio option shown as a card. Use inside RadioGroup. */
export function ChoiceCard({ value, title, text, extra }: { value: string; title: string; text: string; extra?: React.ReactNode }) {
  const id = `choice-${value}`;
  return (
    <FieldLabel htmlFor={id} className="cursor-pointer rounded-2xl! has-data-checked:border-foreground has-data-checked:bg-primary/50">
      <Field orientation="horizontal" className="p-4!">
        <RadioGroupItem value={value} id={id} className="mt-0.5" />
        <FieldContent>
          <FieldTitle className="text-base font-normal">{title}</FieldTitle>
          <FieldDescription>{text}</FieldDescription>
          {extra}
        </FieldContent>
      </Field>
    </FieldLabel>
  );
}
