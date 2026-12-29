"use client";

import { Alert02Icon, ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon, Delete02Icon, ImageUpload01Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { useId, useRef, useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Photo } from "@/components/shared/photo";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { PHOTO_TYPES } from "../api/uploads.api";
import { usePhotoUploads } from "../hooks/use-photo-uploads";

type Props = { value: string[]; onChange: (value: string[]) => void; max?: number; label?: string; optional?: boolean; error?: string };

const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
const move = (list: string[], from: number, to: number) => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; };

/** Photo uploader: choose, drop or paste, with previews, progress, retry and, for several photos, an order. */
export function PhotoField({ value, onChange, max = 1, label, optional, error }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [dragged, setDragged] = useState<number | null>(null);
  const many = max > 1;
  const { uploads, free, add, retry, drop, said } = usePhotoUploads({ value, onChange, max });

  const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");
  const choose = () => input.current?.click();
  const current = !many && value[0];

  return (
    <Field
      data-invalid={error ? true : undefined}
      className="relative"
      onDragOver={(e) => { if (hasFiles(e)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(e) => { if (hasFiles(e)) { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); } }}
      onPaste={(e) => { const files = [...e.clipboardData.files]; if (files.length) { e.preventDefault(); add(files); } }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id}>{label ?? (many ? "Photos" : "Photo")}</FieldLabel>
        {many && <span className="text-xs text-muted-foreground tabular-nums">{value.length} of {max}</span>}
      </div>

      {current && (
        <Attachment className={cn("w-full overflow-hidden rounded-2xl", over && "border-primary bg-muted")}>
          <AttachmentMedia variant="image" className="h-56 w-full rounded-xl"><Photo src={current} alt="Current photo" fill sizes="(min-width: 640px) 560px, 100vw" className="aspect-auto! object-contain" /></AttachmentMedia>
          <AttachmentContent className="px-1.5 text-muted-foreground">{over ? "Drop to replace" : "Drop a new photo here, or"}</AttachmentContent>
          <AttachmentActions className="gap-1">
            <Button id={id} type="button" variant="outline" size="lg" onClick={choose}><Icon icon={ImageUpload01Icon} />Replace</Button>
            {optional && <Button type="button" variant="ghost" size="icon-lg" aria-label="Remove photo" onClick={() => onChange([])}><Icon icon={Delete02Icon} /></Button>}
          </AttachmentActions>
        </Attachment>
      )}

      {many && value.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {value.map((src, i) => (
            <li key={src} draggable
              onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); setDragged(i); }}
              onDragOver={(e) => { if (dragged !== null) e.preventDefault(); }}
              onDragEnter={() => { if (dragged !== null && dragged !== i) { onChange(move(value, dragged, i)); setDragged(i); } }}
              onDrop={(e) => { if (dragged !== null) e.preventDefault(); }}
              onDragEnd={() => setDragged(null)}
              className={cn("cursor-grab transition-opacity active:cursor-grabbing", dragged === i && "opacity-40")}>
              <Attachment orientation="vertical" className="w-full! rounded-2xl">
                <AttachmentMedia variant="image" className="rounded-xl"><Photo src={src} alt={`Photo ${i + 1}`} fill sizes="(min-width: 640px) 140px, 50vw" draggable={false} /></AttachmentMedia>
                <AttachmentActions><AttachmentAction variant="secondary" size="icon-sm" className="rounded-full shadow-sm" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(value.filter((v) => v !== src))}><Icon icon={Cancel01Icon} /></AttachmentAction></AttachmentActions>
                <AttachmentContent className="flex w-full items-center justify-between">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => onChange(move(value, i, i - 1))}><Icon icon={ArrowLeft01Icon} /></Button>
                  {i === 0 ? "Cover" : i + 1}
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move photo ${i + 1} later`} disabled={i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))}><Icon icon={ArrowRight01Icon} /></Button>
                </AttachmentContent>
              </Attachment>
            </li>
          ))}
        </ul>
      )}

      {uploads.length > 0 && (
        <ul className="space-y-2">
          {uploads.map((u) => (
            <li key={u.id}>
              <Attachment state={u.error ? "error" : u.progress === null ? "idle" : u.progress === 100 ? "processing" : "uploading"} className="w-full rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element -- a file still on this device */}
                <AttachmentMedia variant={u.error ? "icon" : "image"} className="rounded-xl">{u.error ? <Icon icon={Alert02Icon} /> : <img src={u.preview} alt="" />}</AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle className="leading-normal">{u.file.name}</AttachmentTitle>
                  <AttachmentDescription className={u.error ? "whitespace-normal" : undefined}>{u.error ?? `${fileSize(u.file.size)} · ${u.progress === null ? "Waiting" : u.progress === 100 ? "Finishing" : `${u.progress}%`}`}</AttachmentDescription>
                  {!u.error && <Progress value={u.progress ?? 0} aria-label={`Uploading ${u.file.name}`} className="mt-1.5" />}
                </AttachmentContent>
                <AttachmentActions>
                  {u.error && <AttachmentAction size="icon-lg" aria-label={`Try ${u.file.name} again`} onClick={() => retry(u)}><Icon icon={RefreshIcon} /></AttachmentAction>}
                  <AttachmentAction size="icon-lg" aria-label={u.error ? `Remove ${u.file.name}` : `Cancel ${u.file.name}`} onClick={() => drop(u.id)}><Icon icon={Cancel01Icon} /></AttachmentAction>
                </AttachmentActions>
              </Attachment>
            </li>
          ))}
        </ul>
      )}

      {!current && (many ? free > 0 : uploads.length === 0) && (
        <Button id={id} type="button" variant="outline" onClick={choose} className={cn("h-auto w-full flex-col gap-1 rounded-2xl border-dashed px-4 py-7 text-sm font-normal whitespace-normal", value.length > 0 && "py-4", over && "border-primary bg-muted")}>
          <span className="mb-1 flex size-10 items-center justify-center rounded-full bg-muted"><Icon icon={ImageUpload01Icon} className="size-5!" /></span>
          {over ? "Drop to upload" : many ? "Drop photos here, or choose files" : "Drop a photo here, or choose a file"}
          <span className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 30 MB{many && ". The first photo is the cover"}</span>
        </Button>
      )}

      <Input ref={input} type="file" tabIndex={-1} aria-hidden accept={PHOTO_TYPES.join(",")} multiple={many} className="hidden" onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
      {error && <FieldError>{error}</FieldError>}
      <span className="sr-only" role="status">{said}</span>
    </Field>
  );
}
