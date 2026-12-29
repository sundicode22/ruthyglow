"use client";

import { Alert02Icon, ArrowLeft02Icon, ArrowRight02Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import { Photo } from "@/components/shared/photo";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/shared/icon";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { RadioGroup } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { cart } from "@/features/cart/hooks/use-cart";
import { useCartDetails } from "@/features/cart/hooks/use-cart-details";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { useStep } from "@/hooks/use-step";
import type { Content } from "@/features/content/registry";
import { formatDate, formatPrice } from "@/lib/format";
import { orderTotals } from "@/features/cart/totals";
import { CartEmpty, CartSkeleton } from "@/features/cart/components/cart-view";
import { ChoiceCard } from "@/components/site/choice-card";
import { ContactFields } from "@/features/auth/components/contact-fields";
import { LinkButton } from "@/components/site/link-button";
import { OrderSummary } from "@/features/cart/components/order-summary";
import { ReviewRow } from "@/components/site/review-row";
import { PanelCard } from "@/components/site/section";
import { StepTitle } from "@/components/site/step-title";
import { Stepper } from "@/components/site/stepper";
import { usePlaceOrder } from "../hooks/use-orders";
import { Controller, useWatch } from "react-hook-form";
import { InputField, TextareaField } from "@/components/shared/form-fields";
import { useSignedInContact } from "@/features/auth/hooks/use-contact";
import { checkFields, useZodForm } from "@/hooks/use-zod-form";
import { checkoutSchema } from "../schemas";

const STEPS = ["Your details", "Delivery", "Payment"];
const LAST = STEPS.length - 1;
const STEP_FIELDS = [["name", "phone", "email"], ["deliveryMethod", "city", "address", "note"], ["paymentMethod"]] as const;

export function CheckoutForm({ content }: { content: Content<"checkoutPage"> }) {
  const router = useRouter();
  const { lines, isEmpty, isPending, missing } = useCartDetails();
  const settings = useSettings();
  const { step, go, title } = useStep();
  const { control, handleSubmit, trigger, getValues, setValue } = useZodForm(checkoutSchema, { name: "", phone: "", email: "", deliveryMethod: "delivery", city: "", address: "", note: "" });
  useSignedInContact((field, value) => { if (!getValues(field)) setValue(field, value); });
  const filled = useWatch({ control });
  const delivery = filled.deliveryMethod ?? "delivery";
  const methods = settings.data?.paymentMethods ?? [];
  const payment = filled.paymentMethod ?? methods[0] ?? "whatsapp";

  const blocked = missing.length > 0 || lines.length === 0 || lines.some((l) => l.quantity > l.variant.stock);
  const order = usePlaceOrder();
  const place = handleSubmit(
    (values) =>
      order.mutate(
        { ...values, paymentMethod: payment, items: lines.map(({ variantId, quantity }) => ({ variantId, quantity })) },
        {
          onSuccess: ({ ref, token, paymentLink }) => {
            if (paymentLink) window.location.assign(paymentLink);
            // The order page opens WhatsApp itself, so "back" returns to the order and not to this form.
            else router.push(`/order/${ref}?t=${token}${payment === "whatsapp" ? "&whatsapp=1" : ""}`);
            cart.clear();
          },
        },
      ),
    (errors) => go(STEP_FIELDS.findIndex((fields) => fields.some((f) => f in errors))),
  );
  /** Checks this step's fields, then moves on or places the order. */
  const next = async (event: React.FormEvent) => {
    event.preventDefault();
    if (step === LAST) return order.isPending || blocked ? undefined : place(event);
    if (await checkFields({ trigger, getValues, setValue }, STEP_FIELDS[step])) go(step + 1);
  };

  if (order.isSuccess) {
    return <div role="status" className="flex flex-col items-center gap-4 py-20 text-center text-lg"><Spinner className="size-7" />{order.data.paymentLink ? "Order saved. Opening the payment page." : "Order saved. Taking you there now."}</div>;
  }
  if (isEmpty) return <CartEmpty />;
  if (isPending || settings.isPending) return <CartSkeleton />;
  if (!settings.data) return <Button size="pill" onClick={() => settings.refetch()}>Could not load checkout. Try again</Button>;

  const s = settings.data;
  const totals = orderTotals(lines, delivery, s);
  const problem = order.error?.message ?? (blocked ? "Something in your cart is not available in that quantity." : null);

  const summary = (
    <>
      <ItemGroup className="mb-5 gap-3">
        {lines.map((l) => (
          <Item key={l.variantId} className="flex-nowrap gap-3 border-0 p-0">
            <ItemMedia variant="image" className="relative size-14 overflow-hidden rounded-xl bg-card"><Photo src={l.product.images[0]} alt="" fill sizes="56px" className="object-cover" /></ItemMedia>
            <ItemContent className="gap-0">
              <ItemTitle className="text-base font-normal">{l.product.name}</ItemTitle>
              <ItemDescription className="text-sm text-foreground/65">{l.quantity} × size {l.variant.size}{l.product.isPreorder && l.product.preorderShipDate && `, ships ${formatDate(l.product.preorderShipDate)}`}</ItemDescription>
            </ItemContent>
            <ItemActions className="text-sm">{formatPrice(l.unitPrice * l.quantity)}</ItemActions>
          </Item>
        ))}
      </ItemGroup>
      <Separator className="mb-4 bg-foreground/15" />
      <OrderSummary totals={totals} delivery={step === 0 ? "later" : delivery} />
    </>
  );

  return (
    <form noValidate className="scroll-mt-20" onSubmit={next}>
      <Stepper label="Checkout" steps={STEPS} current={step} onSelect={order.isPending ? undefined : go} />
      <Accordion className="mb-8 rounded-2xl border-0 bg-panel lg:hidden">
        <AccordionItem value="order">
          <AccordionTrigger className="px-5 py-4 text-base font-normal">Your order: {formatPrice(totals.total)}</AccordionTrigger>
          <AccordionContent className="px-5 pb-5 text-base">{summary}</AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <div>
          {step === 0 && (
            <section className="step">
              <StepTitle ref={title}>How can we reach you?</StepTitle>
              <ContactFields control={control} />
            </section>
          )}
          {step === 1 && (
            <section className="step space-y-6">
              <StepTitle ref={title}>How will you get your nails?</StepTitle>
              <Controller control={control} name="deliveryMethod" render={({ field }) => (
              <RadioGroup aria-label="Delivery" value={field.value} onValueChange={field.onChange} className="grid gap-2 sm:grid-cols-2">
                <ChoiceCard value="delivery" title="Delivery" text={s.freeDeliveryFrom ? `${formatPrice(s.deliveryFee)}, free from ${formatPrice(s.freeDeliveryFrom)}` : formatPrice(s.deliveryFee)} />
                <ChoiceCard value="pickup" title="Pick up" text={["Free", s.address || "at the studio"].join(", ")} />
              </RadioGroup>
              )} />
              {delivery === "delivery" && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <InputField control={control} name="city" id="city" label="City" autoComplete="address-level2" />
                  <InputField control={control} name="address" id="address" label="Area and landmark" autoComplete="street-address" />
                </div>
              )}
              <TextareaField control={control} name="note" id="note" label="Note (optional)" rows={3} placeholder="Nail measurements, a gift message or delivery times" />
            </section>
          )}
          {step === 2 && (
            <section className="step space-y-6">
              <StepTitle ref={title}>Check and pay</StepTitle>
              <ItemGroup className="gap-2">
                <ReviewRow label="Contact" lines={[filled.name ?? null, [filled.phone, filled.email].filter(Boolean).join(", ")]} onChange={() => go(0)} />
                <ReviewRow label="Delivery" lines={[delivery === "pickup" ? "Pick up at the studio" : [filled.address, filled.city].join(", "), filled.note ? `Note: ${filled.note}` : null]} onChange={() => go(1)} />
              </ItemGroup>
              <RadioGroup aria-label="Payment" value={payment} onValueChange={(v) => setValue("paymentMethod", v as typeof payment)} className="grid gap-2">
                {methods.includes("fapshi") && (
                  <ChoiceCard value="fapshi" title={content.payTitle} text={content.payText} extra={<span className="mt-2 flex gap-1.5"><Badge className="bg-amber-200 font-normal text-amber-950">MTN MoMo</Badge><Badge className="bg-orange-200 font-normal text-orange-950">Orange Money</Badge></span>} />
                )}
                {methods.includes("whatsapp") && <ChoiceCard value="whatsapp" title={content.whatsappTitle} text={content.whatsappText} />}
              </RadioGroup>
            </section>
          )}

          {problem && (
            <Alert variant="destructive" className="mt-6 rounded-2xl p-4">
              <Icon icon={Alert02Icon} />
              <AlertDescription className="text-sm">{problem} {blocked && <LinkButton href="/cart" size="lg" variant="outline" className="mt-2">Open cart</LinkButton>}</AlertDescription>
            </Alert>
          )}
          <div className="mt-8 flex items-center gap-2">
            {step > 0 && <Button type="button" variant="ghost" size="pill" disabled={order.isPending} onClick={() => go(step - 1)}><Icon icon={ArrowLeft02Icon} />Back</Button>}
            <Button type="submit" size="pill" disabled={order.isPending || (step === LAST && blocked)} className="h-12 flex-1 bg-foreground px-7 text-base text-background hover:bg-foreground/85 sm:flex-none">
              {order.isPending ? <><Spinner />Saving your order</> : step < LAST ? <>Continue<Icon icon={ArrowRight02Icon} /></> : payment === "fapshi" ? `Pay ${formatPrice(totals.amountDueNow)}` : "Send order on WhatsApp"}
            </Button>
          </div>
          {step === LAST && payment === "fapshi" && <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Icon icon={Shield01Icon} className="size-4 shrink-0" />{content.reassurance}</p>}
        </div>
        <PanelCard className="hidden lg:sticky lg:top-20 lg:block"><h2 className="mb-5 text-xl tracking-tight">Your order</h2>{summary}</PanelCard>
      </div>
    </form>
  );
}
