import { cn } from "cn";
import { Card } from "@/components/ui/card";

/** One part of the page. The whole site is a single white page: parts are set apart by space only, never by a box or a background. */
export function Section({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("reveal px-4 py-10 sm:px-8 sm:py-14", className)} {...props} />;
}

/** Blue side panel for summaries. */
export function PanelCard({ className, ...props }: React.ComponentProps<typeof Card>) {
  return <Card className={cn("block self-start rounded-2xl bg-panel p-6 text-base ring-0", className)} {...props} />;
}

type HeadingProps = {
  label?: string;
  title: React.ReactNode;
  /** Grey second part of the heading. */
  muted?: React.ReactNode;
  aside?: React.ReactNode;
  as?: "h1" | "h2";
  center?: boolean;
  className?: string;
};

export function Heading({ label, title, muted, aside, as: Tag = "h2", center, className }: HeadingProps) {
  return (
    <div className={cn("mb-8 flex flex-col gap-5 sm:mb-10", center ? "items-center text-center" : "md:flex-row md:items-end md:justify-between", className)}>
      <div>
        {label && <p className="mb-2 text-sm">/{label}</p>}
        <Tag className={cn("tracking-tight text-balance", Tag === "h1" ? "text-4xl leading-[1.12] sm:text-5xl" : "text-3xl leading-[1.15] sm:text-4xl")}>
          {title}
          {muted && <span className="block text-soft">{muted}</span>}
        </Tag>
      </div>
      {aside && <div className={cn("flex max-w-sm flex-col gap-4 text-sm text-muted-foreground", !center && "md:items-end md:text-right")}>{aside}</div>}
    </div>
  );
}

/** A heading whose words come from the dashboard, with an optional button. */
export function ContentHeading({ content, as, center, children }: { content: { label: string; title: string; muted: string; text: string }; as?: "h1" | "h2"; center?: boolean; children?: React.ReactNode }) {
  return (
    <Heading as={as} center={center} label={content.label} title={content.title} muted={content.muted}
      aside={content.text || children ? <>{content.text && <p>{content.text}</p>}{children}</> : undefined} />
  );
}
