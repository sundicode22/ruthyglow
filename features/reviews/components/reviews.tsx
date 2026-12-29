import { QuoteUpIcon, StarIcon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { Icon } from "@/components/shared/icon";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import type { Review } from "@/features/reviews/server/queries";

export const Stars = ({ rating }: { rating: number }) => (
  <span role="img" aria-label={`${rating} out of 5`} className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => <Icon key={n} icon={StarIcon} className={cn("size-4", n <= rating ? "fill-foreground" : "text-soft")} />)}
  </span>
);

export function ReviewCard({ review, className }: { review: Review; className?: string }) {
  return (
    <Card className={cn("h-full rounded-2xl bg-muted py-6 text-base ring-0", className)}>
      <CardContent className="space-y-4 px-6">
        <Icon icon={QuoteUpIcon} className="size-9 fill-current text-soft/60" />
        <blockquote className="text-lg leading-relaxed">{review.body}</blockquote>
      </CardContent>
      <CardFooter className="mt-auto justify-between gap-3 px-6 text-sm">
        <span>{review.name}{review.isSample && <span className="text-muted-foreground"> (placeholder)</span>}</span>
        <Stars rating={review.rating} />
      </CardFooter>
    </Card>
  );
}

/** Up to three reviews are tilted like in the design. More become a carousel. */
export function ReviewWall({ reviews }: { reviews: Review[] }) {
  if (reviews.length <= 3) {
    return (
      <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-3 md:gap-6 md:pb-12">
        {reviews.map((r, i) => (
          <ReviewCard key={r.id} review={r} className={cn(reviews.length === 3 && ["md:translate-y-6 md:-rotate-6", "bg-primary", "md:translate-y-6 md:rotate-6"][i])} />
        ))}
      </div>
    );
  }
  return (
    <Carousel opts={{ align: "start" }} aria-label="Reviews">
      <CarouselContent>
        {reviews.map((r, i) => <CarouselItem key={r.id} className="sm:basis-1/2 lg:basis-1/3"><ReviewCard review={r} className={cn(i % 3 === 1 && "bg-primary")} /></CarouselItem>)}
      </CarouselContent>
      <div className="mt-5 flex justify-center gap-2"><CarouselPrevious className="static size-10 translate-0" /><CarouselNext className="static size-10 translate-0" /></div>
    </Carousel>
  );
}
