"use client";

import { Photo } from "@/components/shared/photo";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/shared/choice";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { humanize } from "@/lib/format";
import { useUploading } from "@/features/uploads/hooks/use-photo-uploads";

export const Thumb = ({ src }: { src: string | null }) => (
  <span className="relative block size-10 shrink-0 overflow-hidden rounded-lg bg-muted">{src && <Photo src={src} alt="" fill sizes="40px" className="object-cover" />}</span>
);

export function StatusSelect({ value, options, onChange, label, disabled }: { value: string; options: readonly string[]; onChange: (v: string) => void; label: string; disabled?: boolean }) {
  return (
    <Choice label={label} value={value} disabled={disabled} onChange={onChange} options={options.map((o) => ({ value: o, label: humanize(o) }))} />
  );
}

export function DeleteButton({ what, onDelete, note }: { what: string; onDelete: () => void; note?: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button type="button" variant="destructive" size="lg" />}>Delete</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Delete {what}?</AlertDialogTitle><AlertDialogDescription>{note ?? "This cannot be undone."}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Keep it</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={onDelete}>Delete</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Side panel with a form. Shared by products, services, collections and gallery. */
export function EditSheet({ open, onClose, title, onSubmit, saving, onDelete, children }: { open: boolean; onClose: () => void; title: string; onSubmit: (event: React.FormEvent) => unknown; saving: boolean; onDelete?: React.ReactNode; children: React.ReactNode }) {
  const uploading = useUploading();
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full! sm:max-w-xl!">
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (!uploading) onSubmit(e); }} className="flex h-full min-h-0 flex-col">
          <SheetHeader><SheetTitle className="text-xl tracking-tight">{title}</SheetTitle><SheetDescription>Changes show on the site right after you save.</SheetDescription></SheetHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-6">{children}</div>
          <SheetFooter className="flex-row justify-between border-t"><Button type="submit" size="lg" disabled={saving || uploading}>{saving ? "Saving" : uploading ? "Uploading photo" : "Save"}</Button>{onDelete}</SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
