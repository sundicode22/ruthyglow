import Link from "next/link";
import { Fragment } from "react";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { breadcrumbLd } from "@/lib/seo";

/** Visible trail plus the matching structured data. The last item is the current page. */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: "Home", path: "/" }, ...items];
  return (
    <>
      <JsonLd data={breadcrumbLd(all)} />
      <Breadcrumb className="mb-6">
        <BreadcrumbList className="text-sm">
          {all.map((item, i) => (
            <Fragment key={item.path}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {i === all.length - 1 ? <BreadcrumbPage>{item.name}</BreadcrumbPage> : <BreadcrumbLink render={<Link href={item.path} />}>{item.name}</BreadcrumbLink>}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </>
  );
}
