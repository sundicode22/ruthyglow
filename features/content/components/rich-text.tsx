import { cn } from "cn";
import { formatPrice } from "@/lib/format";
import { fillTokens } from "@/features/payments/receipt";
import { getSettings } from "@/features/settings/server/queries";

export async function getTokens() {
  const s = await getSettings();
  return { deliveryFee: formatPrice(s.deliveryFee), freeDeliveryFrom: formatPrice(s.freeDeliveryFrom) };
}

/** Text from the dashboard: "## Title", "- list item", and an empty line between paragraphs. */
export async function RichText({ children, className }: { children: string; className?: string }) {
  const lines = fillTokens(children, await getTokens()).split(/\r?\n/);
  const blocks: { type: "h2" | "ul" | "p"; lines: string[] }[] = [];
  let open = false;
  for (const line of lines) {
    if (!line.trim()) { open = false; continue; }
    const type = line.startsWith("## ") ? "h2" : line.startsWith("- ") ? "ul" : "p";
    const last = blocks.at(-1);
    const value = type === "p" ? line : line.replace(/^(## |- )/, "");
    if (open && last?.type === type && type !== "h2") last.lines.push(value);
    else blocks.push({ type, lines: [value] });
    open = true;
  }
  return (
    <div className={cn("space-y-4 leading-relaxed text-foreground/80", className)}>
      {blocks.map((b, i) =>
        b.type === "h2" ? <h2 key={i} className="pt-6 text-2xl tracking-tight text-foreground first:pt-0">{b.lines[0]}</h2>
        : b.type === "ul" ? <ul key={i} className="ml-5 list-disc space-y-1.5">{b.lines.map((l, j) => <li key={j}>{l}</li>)}</ul>
        : <p key={i}>{b.lines.join(" ")}</p>,
      )}
    </div>
  );
}
