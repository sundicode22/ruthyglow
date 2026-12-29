"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { WEEKDAYS } from "@/lib/constants";
import type { StoreSettings } from "@/server/db/schema";
import { Panel } from "@/components/admin/charts";
import { AdminPage } from "@/components/admin/page";
import { useConnections, useSaveSettings, useSettings } from "../hooks/use-settings";
import { Controller, useWatch } from "react-hook-form";
import { InputField, NumberField, SwitchField, TimeField } from "@/components/shared/form-fields";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { settingsBody } from "../schemas";

export function Settings() {
  const { data, refetch, error } = useSettings();
  if (!data) return <AdminPage title="Settings">{error ? <Button size="lg" onClick={() => refetch()}>Try again</Button> : <Skeleton className="h-[60vh] rounded-2xl" />}</AdminPage>;
  const { paymentMethods: _methods, ...initial } = data;
  return <SettingsForm initial={initial} />;
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const { control, handleSubmit } = useZodForm(settingsBody, initial);
  const hours = useWatch({ control, name: "hours" });
  const save = useSaveSettings();
  return (
    <form noValidate className="contents" onSubmit={handleSubmit((values) => save.mutate(values), showProblem)}>
      <AdminPage title="Settings" text="Used on the site, in WhatsApp links and by search engines" action={<Button type="submit" size="lg" disabled={save.isPending}>{save.isPending ? "Saving" : "Save settings"}</Button>}>
        <div className="grid gap-3 xl:grid-cols-2">
          <Panel title="Contact"><div className="grid gap-4 sm:grid-cols-2">
            <InputField control={control} name="whatsapp" label="WhatsApp number" type="tel" hint="With the country code, for example 237 6…. Orders are sent here." />
            <InputField control={control} name="phone" label="Phone" type="tel" />
            <InputField control={control} name="email" label="Email" type="email" />
            <InputField control={control} name="address" label="Address" />
            <InputField control={control} name="city" label="City" />
            <InputField control={control} name="country" label="Country" />
          </div></Panel>
          <Panel title="Opening hours"><ul className="space-y-2 text-sm">
            {[1, 2, 3, 4, 5, 6, 0].map((i) => (
              <li key={i} className="flex min-h-10 items-start gap-3">
                <Controller control={control} name={`hours.${i}`} render={({ field }) => (
                  <Switch aria-label={`Open on ${WEEKDAYS[i]}`} className="mt-2.5" checked={field.value !== null} onCheckedChange={(open) => field.onChange(open ? { open: "09:00", close: "18:00" } : null)} />
                )} />
                <span className="w-24 leading-10">{WEEKDAYS[i]}</span>
                {hours[i] ? <>
                  <TimeField control={control} name={`hours.${i}.open`} label={`${WEEKDAYS[i]} opens`} className={hourField} />
                  <span className="leading-10">to</span>
                  <TimeField control={control} name={`hours.${i}.close`} label={`${WEEKDAYS[i]} closes`} className={hourField} />
                </> : <span className="leading-10 text-muted-foreground">Closed</span>}
              </li>
            ))}
          </ul></Panel>
          <Panel title="Orders and bookings"><div className="grid gap-4 sm:grid-cols-2">
            <NumberField control={control} name="deliveryFee" label="Delivery price, FCFA" />
            <NumberField control={control} name="freeDeliveryFrom" label="Free delivery from, FCFA" hint="0 turns this off" />
            <NumberField control={control} name="bookingDepositPercent" label="Booking deposit, %" hint="Paid online when booking. 0 means clients pay at the studio" />
            <NumberField control={control} name="bookingCapacity" label="Clients at the same time" hint="How many can be served at once" />
          </div></Panel>
          <Panel title="Social links"><div className="grid gap-4 sm:grid-cols-2">
            <InputField control={control} name="instagram" label="Instagram" type="url" placeholder="https://instagram.com/…" />
            <InputField control={control} name="tiktok" label="TikTok" type="url" placeholder="https://tiktok.com/@…" />
            <InputField control={control} name="facebook" label="Facebook" type="url" placeholder="https://facebook.com/…" />
          </div></Panel>
          <Panel title="Payments, email, sign-in and photos" className="xl:col-span-2"><div className="space-y-4">
            <SwitchField control={control} name="whatsappCheckout" label="Also offer WhatsApp at checkout" />
            <Connections />
          </div></Panel>
        </div>
      </AdminPage>
    </form>
  );
}
/** The day is written next to it, so the label is only for screen readers. */
const hourField = "w-24 *:data-[slot=field-label]:sr-only";

function Connections() {
  const { data } = useConnections();
  if (!data) return <Skeleton className="h-16" />;
  const rows = [
    { name: "Mobile Money (Fapshi)", on: data.fapshi, text: data.fapshi ? (data.fapshiLive ? "Live payments" : "Test mode: no real money moves") : "Add FAPSHI_API_USER and FAPSHI_API_KEY on the server. Until then, checkout uses WhatsApp." },
    { name: "Payment notifications", on: data.webhook, text: data.webhook ? "Fapshi can tell the site about payments right away" : "Add FAPSHI_WEBHOOK_SECRET. Until then, payments are confirmed when the customer opens their page." },
    { name: "Email (Resend)", on: data.email, text: data.email ? "Sign-in codes, receipts and confirmations are sent" : "Add RESEND_API_KEY and MAIL_FROM on the server. Until then, no email is sent and customers cannot sign in with a code." },
    { name: "Google sign-in", on: data.google, text: data.google ? "Customers can continue with Google" : "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server. Until then, customers sign in with their email." },
    { name: "Photos (Cloudinary)", on: data.photos, text: data.photos ? "New photos are stored and served by Cloudinary" : "Add CLOUDINARY_URL on the server. Until then, new photos are kept on this server's disk." },
  ];
  return (
    <ItemGroup className="gap-2">
      {rows.map((r) => <Item key={r.name} variant="muted" className="rounded-xl"><ItemContent><ItemTitle className="text-sm font-normal">{r.name}</ItemTitle><ItemDescription className="line-clamp-none text-sm">{r.text}</ItemDescription></ItemContent><ItemActions><Badge variant={r.on ? "default" : "outline"} className="font-normal">{r.on ? "Connected" : "Not set up"}</Badge></ItemActions></Item>)}
    </ItemGroup>
  );
}
