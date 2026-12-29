import { cn } from "cn";
import Link from "next/link";
import { getCategories } from "@/features/catalog/server/queries";

export async function CollectionNav({ active }: { active?: string }) {
  const categories = await getCategories();
  const items = [{ href: "/shop", label: "All", slug: undefined }, ...categories.map((c) => ({ href: `/collections/${c.slug}`, label: c.name, slug: c.slug }))];
  return (
    <nav aria-label="Collections" className="mb-5 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link key={item.href} href={item.href} aria-current={item.slug === active ? "page" : undefined} className={cn("rounded-full px-4 py-2 text-sm transition-colors", item.slug === active ? "bg-primary" : "bg-muted hover:bg-accent")}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
