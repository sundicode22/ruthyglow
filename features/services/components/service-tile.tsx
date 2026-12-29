import { cn } from "cn";
import { Photo } from "@/components/shared/photo";
import { openPhoto, SharedPhoto } from "@/components/shared/transitions";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { formatDuration, formatPrice } from "@/lib/format";
import type { ServiceItem } from "../types";

/** Works with rows from the database and with rows from the API, where dates are text. */
type Service = Omit<ServiceItem, "createdAt" | "updatedAt">;

export const servicePrice = (s: Pick<Service, "price" | "priceFrom">) => `${s.priceFrom ? "From " : ""}${formatPrice(s.price)}`;

/** Photo tile with the title on the picture. */
export function ServiceTile({ service, className }: { service: Service; className?: string }) {
  return (
    <SharedPhoto name={`service-${service.slug}`}>
    <Link href={`/services/${service.slug}`} prefetch transitionTypes={openPhoto} className={cn("group relative block min-h-44 overflow-hidden rounded-2xl bg-muted", className)}>
      <Photo src={service.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      <span className="absolute inset-0 bg-linear-to-t from-black/65 via-black/15 to-transparent" />
      <span className="absolute inset-x-5 bottom-4 text-2xl leading-tight tracking-tight text-balance text-white">{service.name}</span>
    </Link>
    </SharedPhoto>
  );
}

export function ServiceRow({ service, related }: { service: Service; /** On the page of another service. */ related?: boolean }) {
  return (
    <Card className="group relative block overflow-visible rounded-none bg-transparent py-0 text-base ring-0">
      <SharedPhoto name={related ? null : `service-${service.slug}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
        <Photo src={service.image} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      </div>
      </SharedPhoto>
      <h3 className="mt-3 text-lg leading-tight">
        <Link href={`/services/${service.slug}`} prefetch transitionTypes={openPhoto} className="after:absolute after:inset-0">{service.name}</Link>
      </h3>
      <p className="mt-0.5 text-sm text-muted-foreground">{service.summary}</p>
      <p className="mt-1.5 text-sm">
        {servicePrice(service)} <span className="text-muted-foreground">for {formatDuration(service.durationMinutes)}</span>
      </p>
    </Card>
  );
}
