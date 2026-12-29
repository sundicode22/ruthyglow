import { Suspense } from "react";
import { LinkPager } from "@/components/shared/link-pager";
import { LinkButton } from "@/components/site/link-button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProductList } from "../schemas";
import { getFacets, getProductPage } from "../server/queries";
import { pageAddress, shopQuery } from "../shop-address";
import { ProductGrid } from "./product-card";
import { ShopFilters } from "./shop-filters";

type Address = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Address>; path: string; fixed?: Partial<ProductList>; filters?: boolean; empty?: React.ReactNode };

/** A list of sets with pages, and filters when asked. The first page is in the HTML, so search engines see it. */
export async function ShopList({ searchParams, ...props }: Props) {
  const first = <Results address={{}} {...props} filters={false} loading={props.filters} />;
  return <Suspense fallback={first}><Asked searchParams={searchParams} {...props} /></Suspense>;
}
const Asked = async ({ searchParams, ...props }: Props) => <Results address={await searchParams} {...props} />;

async function Results({ address, path, fixed, filters, loading, empty }: Omit<Props, "searchParams"> & { address: Address; loading?: boolean }) {
  const [list, facets] = await Promise.all([getProductPage(shopQuery(address, fixed)), getFacets()]);
  return (
    <>
      {filters && <ShopFilters facets={facets} total={list.total} />}
      {loading && <Skeleton className="mb-8 h-8 max-w-2xl" />}
      {list.items.length ? <ProductGrid products={list.items} priority={4} /> : (empty ?? (
        <Empty>
          <EmptyHeader><EmptyTitle className="text-lg">No set matches these filters</EmptyTitle><EmptyDescription className="text-sm">Try another shape or length.</EmptyDescription></EmptyHeader>
          <LinkButton href={path}>Clear filters</LinkButton>
        </Empty>
      ))}
      <LinkPager page={list.page} pages={list.pages} addresses={Array.from({ length: list.pages }, (_, i) => `${path}${pageAddress(address, i + 1)}`)} />
    </>
  );
}
