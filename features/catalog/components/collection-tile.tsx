import { Photo } from "@/components/shared/photo";
import Link from "next/link";
import type { Category } from "@/features/catalog/server/queries";

export const CollectionTile = ({ category }: { category: Category }) => (
  <Link href={`/collections/${category.slug}`} prefetch className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
    {category.image && <Photo src={category.image} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
    <span className="absolute inset-0 bg-linear-to-t from-black/65 via-black/10 to-transparent" />
    <span className="absolute inset-x-4 bottom-4 text-white">
      <span className="block text-xl leading-tight tracking-tight sm:text-2xl">{category.name}</span>
      <span className="text-sm text-white/85">{category.products} set{category.products === 1 ? "" : "s"}</span>
    </span>
  </Link>
);
