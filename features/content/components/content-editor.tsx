"use client";

import { ArrowDown01Icon, ArrowUp01Icon, Delete02Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field as FormGroup, FieldTitle } from "@/components/ui/field";
import { Choice } from "@/components/shared/choice";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { contentKeys, contentRegistry, contentSchema, type ContentKey, type Field } from "@/features/content/registry";
import { humanize } from "@/lib/format";
import { AdminPage } from "@/components/admin/page";
import { useUploading } from "@/features/uploads/hooks/use-photo-uploads";
import { useAdminContent, useResetContent, useSaveContent } from "../hooks/use-content";
import { type Control, useFieldArray } from "react-hook-form";
import { FormField, InputField, SwitchField, TextareaField } from "@/components/shared/form-fields";
import { FormPhoto } from "@/features/uploads/components/form-photo";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";

type Values = Record<string, unknown>;
const pages = [...new Set(contentKeys.map((k) => contentRegistry[k].page))];
const emptyValue = (field: Field) => (field.type === "toggle" ? false : field.type === "list" ? [] : field.type === "select" ? field.options[0] : "");

export function ContentEditor() {
  const query = useAdminContent();
  return (
    <AdminPage title="Pages and text" text="The words and photos on the site. Changes show right after you save.">
      {query.isPending ? <Skeleton className="h-[60vh] rounded-2xl" />
        : !query.data ? <Button size="lg" className="self-start" onClick={() => query.refetch()}>Could not load the text. Try again</Button>
        : (
          <Tabs defaultValue={pages[0]} className="gap-4">
            <TabsList className="h-auto max-w-full flex-wrap justify-start">{pages.map((p) => <TabsTrigger key={p} value={p} className="h-7">{p}</TabsTrigger>)}</TabsList>
            {pages.map((page) => (
              <TabsContent key={page} value={page}>
                <Accordion className="rounded-2xl">
                  {contentKeys.filter((k) => contentRegistry[k].page === page).map((key) => (
                    <AccordionItem key={key} value={key}>
                      <AccordionTrigger className="px-5 py-4 text-base font-normal">{contentRegistry[key].label}{(query.data[key] as Values).visible === false && <span className="mr-auto pl-2 text-muted-foreground">Hidden</span>}</AccordionTrigger>
                      {/* The key loads fresh values into the form after a save or a reset. */}
                      <AccordionContent className="px-5 pb-5"><SectionForm key={JSON.stringify(query.data[key])} section={key} initial={query.data[key]} /></AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </TabsContent>
            ))}
          </Tabs>
        )}
    </AdminPage>
  );
}

function SectionForm({ section, initial }: { section: ContentKey; initial: Values }) {
  const { fields } = contentRegistry[section];
  const [schema] = useState(() => contentSchema(fields));
  const { control, handleSubmit } = useZodForm(schema, initial);
  const uploading = useUploading();
  const save = useSaveContent(section);
  const reset = useResetContent(section);
  return (
    <form noValidate className="max-w-2xl space-y-5" onSubmit={(e) => { e.preventDefault(); if (!uploading) void handleSubmit((values) => save.mutate(values), showProblem)(e); }}>
      <Fields fields={fields} control={control} id={section} />
      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={save.isPending || uploading}>{save.isPending ? "Saving" : uploading ? "Uploading photo" : "Save"}</Button>
        <AlertDialog>
          <AlertDialogTrigger render={<Button type="button" size="lg" variant="ghost" />}>Use original text</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Go back to the original text?</AlertDialogTitle><AlertDialogDescription>Your changes to this section will be lost.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Keep mine</AlertDialogCancel><AlertDialogAction onClick={() => reset.mutate()}>Use original</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </form>
  );
}

/** `prefix` is the place in the form, for example "steps.0.". `id` keeps the ids of different sections apart. */
type Place = { control: Control<Values, unknown, Values>; prefix?: string; id: string };

function Fields({ fields, control, prefix = "", id: section }: Place & { fields: Field[] }) {
  return fields.map((field) => {
    const name = `${prefix}${field.name}`;
    const shared = { control, name, id: `${section}-${name}`, label: `${field.label}${"optional" in field && field.optional ? " (optional)" : ""}` };
    switch (field.type) {
      case "toggle":
        return <SwitchField key={name} control={control} name={name} label={field.label} />;
      case "image":
        return <FormPhoto key={name} control={control} name={name} label={field.label} />;
      case "select":
        return <FormField key={name} {...shared}>{(input) => <Choice {...input} value={String(input.value)} options={field.options.map((o) => ({ value: o, label: humanize(o) }))} />}</FormField>;
      case "textarea":
        return <TextareaField key={name} {...shared} hint={field.hint} rows={2} />;
      case "markdown":
        return <TextareaField key={name} {...shared} rows={14} hint={<>Start a line with ## for a title or - for a list. Leave an empty line between paragraphs. {field.hint}</>} />;
      case "list":
        return <ListField key={name} field={field} control={control} prefix={name} id={section} />;
      default:
        return <InputField key={name} {...shared} hint={field.hint} />;
    }
  });
}

// The fields are only known while running, so the list type is stated here.
function ListField({ field, control, prefix = "", id }: Place & { field: Extract<Field, { type: "list" }> }) {
  const { fields: items, append, move, remove } = useFieldArray({ control: control as unknown as Control<Record<string, Values[]>>, name: prefix });
  return (
    <FormGroup>
      <FieldTitle>{field.label}</FieldTitle>
      <div className="space-y-3">
        {items.map((item, i) => (
          <Card key={item.id} className="gap-4 rounded-2xl bg-muted/60 p-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">{field.itemLabel} {i + 1}
              <span className="flex gap-1">
                <Button type="button" variant="ghost" size="icon-lg" aria-label={`Move ${field.itemLabel} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)}><Icon icon={ArrowUp01Icon} /></Button>
                <Button type="button" variant="ghost" size="icon-lg" aria-label={`Move ${field.itemLabel} ${i + 1} down`} disabled={i === items.length - 1} onClick={() => move(i, i + 1)}><Icon icon={ArrowDown01Icon} /></Button>
                <Button type="button" variant="ghost" size="icon-lg" aria-label={`Remove ${field.itemLabel} ${i + 1}`} onClick={() => remove(i)}><Icon icon={Delete02Icon} /></Button>
              </span>
            </div>
            <Fields control={control} id={id} prefix={`${prefix}.${i}.`} fields={field.item} />
          </Card>
        ))}
        {items.length < field.max && <Button type="button" variant="outline" size="lg" onClick={() => append(Object.fromEntries(field.item.map((f) => [f.name, emptyValue(f)])))}><Icon icon={PlusSignIcon} />Add {field.itemLabel.toLowerCase()}</Button>}
      </div>
    </FormGroup>
  );
}
