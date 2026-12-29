"use client";

import { Alert02Icon, ArrowLeft02Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { format } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card } from "@/components/ui/card";
import { ItemGroup } from "@/components/ui/item";
import { RadioGroup } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { useStep } from "@/hooks/use-step";
import { formatDuration, formatLongDate, formatPrice, formatTime } from "@/lib/format";
import type { Service } from "@/features/services/server/queries";
import { ChoiceCard } from "@/components/site/choice-card";
import { ContactFields } from "@/features/auth/components/contact-fields";
import { PillGroup } from "@/components/site/pill-group";
import { ReviewRow } from "@/components/site/review-row";
import { PanelCard } from "@/components/site/section";
import { servicePrice } from "@/features/services/components/service-tile";
import { StepTitle } from "@/components/site/step-title";
import { Stepper } from "@/components/site/stepper";
import { useBookingCalendar, usePlaceBooking, useSlots } from "../hooks/use-bookings";
import { Controller, useWatch } from "react-hook-form";
import { TextareaField } from "@/components/shared/form-fields";
import { Field, FieldError } from "@/components/ui/field";
import { useSignedInContact } from "@/features/auth/hooks/use-contact";
import { checkFields, useZodForm } from "@/hooks/use-zod-form";
import { bookingBody } from "../schemas";

const STEPS = ["Service", "Day and time", "Your details", "Confirm"];
const LAST = STEPS.length - 1;
const STEP_FIELDS = [["serviceId"], ["startsAt"], ["name", "phone", "email", "note"], []] as const;

export function BookingForm({ services, policy }: { services: Service[]; policy: string }) {
  const router = useRouter();
  const slug = useSearchParams().get("service");
  const asked = services.find((s) => s.slug === slug);
  const { step, go, title } = useStep(asked ? 1 : 0);
  const settings = useSettings();
  const { control, handleSubmit, trigger, getValues, setValue, formState: { errors } } = useZodForm(bookingBody, { serviceId: asked?.id ?? "", startsAt: "", name: "", phone: "", email: "", note: "" });
  useSignedInContact((field, value) => { if (!getValues(field)) setValue(field, value); });
  const filled = useWatch({ control });
  const { serviceId = "", startsAt: slot = "" } = filled;
  const [day, setDay] = useState<Date>();
  const service = services.find((s) => s.id === serviceId);
  const date = day && format(day, "yyyy-MM-dd");
  const online = settings.data?.paymentMethods.includes("fapshi");
  const deposit = online && service ? Math.ceil((service.price * settings.data!.bookingDepositPercent) / 100) : 0;
  const dueNow = deposit >= 100 ? deposit : 0;

  const calendar = useBookingCalendar();
  const slots = useSlots(serviceId, date);
  const book = usePlaceBooking();
  const place = handleSubmit(
    (values) =>
      book.mutate(values, {
        onSuccess: ({ ref, token, paymentLink }) => {
          if (paymentLink) window.location.assign(paymentLink);
          else router.push(`/booking/${ref}?t=${token}`);
        },
        onError: () => {
          // Usually the time was just taken: go back and pick another.
          setValue("startsAt", "");
          go(1);
        },
      }),
    (problems) => go(STEP_FIELDS.findIndex((fields) => fields.some((f) => f in problems))),
  );
  /** Checks this step's fields, then moves on or books. */
  const next = async (event: React.FormEvent) => {
    event.preventDefault();
    if (book.isPending || book.isSuccess) return;
    if (step === LAST) return place(event);
    if (await checkFields({ trigger, getValues, setValue }, STEP_FIELDS[step])) go(step + 1);
  };

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + (calendar.data?.maxDaysAhead ?? 60));

  return (
    <form noValidate className="scroll-mt-20" onSubmit={next}>
      <Stepper label="Booking" steps={STEPS} current={step} onSelect={book.isPending || book.isSuccess ? undefined : go} />
      {book.error && <Alert variant="destructive" className="mb-6 rounded-2xl p-4"><Icon icon={Alert02Icon} /><AlertDescription className="text-sm">{book.error.message}</AlertDescription></Alert>}
      <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
        <div>
          {step === 0 && (
            <section className="step">
              <StepTitle ref={title}>What would you like?</StepTitle>
              <Controller control={control} name="serviceId" render={({ field, fieldState: { invalid, error } }) => (
                <Field data-invalid={invalid || undefined}>
                  <RadioGroup value={field.value} onValueChange={(v) => { field.onChange(v); setValue("startsAt", ""); }} aria-invalid={invalid} className="grid gap-2 sm:grid-cols-2" aria-label="Service">
                    {services.map((s) => <ChoiceCard key={s.id} value={s.id} title={s.name} text={`${servicePrice(s)}, ${formatDuration(s.durationMinutes)}`} />)}
                  </RadioGroup>
                  <FieldError errors={[error]} />
                </Field>
              )} />
            </section>
          )}
          {step === 1 && (
            <section className="step">
              <StepTitle ref={title}>When suits you?</StepTitle>
              <div className="grid gap-6 md:grid-cols-[auto_1fr]">
                <Card className="justify-self-start rounded-2xl p-3">
                  {calendar.isPending ? <Skeleton className="size-72" /> : (
                    <Calendar mode="single" selected={day} onSelect={(d) => { setDay(d); setValue("startsAt", ""); }} startMonth={start} endMonth={end}
                      disabled={[{ before: start }, { after: end }, { dayOfWeek: calendar.data?.closedWeekdays ?? [] }, ...(calendar.data?.closedDates ?? []).map((c) => new Date(`${c.date}T00:00:00`))]}
                      className="bg-transparent p-0 [--cell-size:--spacing(10)]" />
                  )}
                </Card>
                <div aria-live="polite">
                  {!date ? <p className="text-muted-foreground">Pick a day to see the free times.</p>
                    : slots.isPending ? <div className="flex flex-wrap gap-2">{Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-11 w-20 rounded-full" />)}</div>
                    : slots.error ? <Button type="button" size="pill" variant="outline" onClick={() => slots.refetch()}>Could not load times. Try again</Button>
                    : slots.data.length === 0 ? <p className="text-muted-foreground">No free time on this day. Please try another one.</p>
                    : <><p className="mb-3 text-sm text-muted-foreground">{formatLongDate(`${date}T12:00:00Z`)}</p><PillGroup label="Free times" value={slot || null} onChange={(v) => setValue("startsAt", v, { shouldValidate: true })} options={slots.data.map((s) => ({ value: s, label: formatTime(s) }))} /></>}
                  <FieldError errors={[errors.startsAt]} className="mt-3" />
                </div>
              </div>
            </section>
          )}
          {step === 2 && (
            <section className="step space-y-5">
              <StepTitle ref={title}>How can we reach you?</StepTitle>
              <ContactFields control={control} />
              <TextareaField control={control} name="note" id="note" label="Tell us your idea (optional)" rows={3} placeholder="Colours, length, a link to a photo, or any allergy" />
            </section>
          )}
          {step === 3 && (
            <section className="step">
              <StepTitle ref={title}>All good?</StepTitle>
              <ItemGroup className="gap-2">
                <ReviewRow label="Service" lines={[service?.name ?? null, service ? `${servicePrice(service)}, ${formatDuration(service.durationMinutes)}` : null]} onChange={() => go(0)} />
                <ReviewRow label="Time" lines={[slot ? `${formatLongDate(slot)} at ${formatTime(slot)}` : null]} onChange={() => go(1)} />
                <ReviewRow label="Contact" lines={[filled.name ?? null, [filled.phone, filled.email].filter(Boolean).join(", "), filled.note ? `Note: ${filled.note}` : null]} onChange={() => go(2)} />
              </ItemGroup>
            </section>
          )}
          <div className="mt-8 flex items-center gap-2">
            {step > 0 && <Button type="button" variant="ghost" size="pill" disabled={book.isPending} onClick={() => go(step - 1)}><Icon icon={ArrowLeft02Icon} />Back</Button>}
            <Button type="submit" size="pill" disabled={book.isPending || book.isSuccess} className="h-12 flex-1 bg-foreground px-7 text-base text-background hover:bg-foreground/85 sm:flex-none">
              {book.isPending || book.isSuccess ? <><Spinner />Saving your booking</> : step < LAST ? <>Continue<Icon icon={ArrowRight02Icon} /></> : dueNow ? `Pay ${formatPrice(dueNow)} deposit` : "Book this visit"}
            </Button>
          </div>
        </div>
        <PanelCard className="lg:sticky lg:top-20">
          <h2 className="mb-4 text-xl tracking-tight">Your visit</h2>
          <dl className="space-y-3 text-sm">
            <div><dt className="text-foreground/60">Service</dt><dd className="text-base">{service?.name ?? "Not chosen yet"}</dd></div>
            <div><dt className="text-foreground/60">When</dt><dd className="text-base">{slot ? `${formatLongDate(slot)} at ${formatTime(slot)}` : "Not chosen yet"}</dd></div>
            {service && <div><dt className="text-foreground/60">Price</dt><dd className="text-base">{servicePrice(service)}</dd></div>}
            {service && (dueNow
              ? <div><dt className="text-foreground/60">Deposit now, with Mobile Money</dt><dd className="text-base">{formatPrice(dueNow)}</dd></div>
              : <div><dt className="text-foreground/60">Payment</dt><dd className="text-base">At the studio</dd></div>)}
          </dl>
          <p className="mt-5 text-sm text-foreground/70">{policy}</p>
        </PanelCard>
      </div>
    </form>
  );
}

