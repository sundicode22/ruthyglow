import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { LinkButton } from "@/components/site/link-button";
import { ContentHeading, Section } from "@/components/site/section";
import { Card, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export async function generateMetadata() {
  const c = await getContent("sizeGuidePage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/size-guide" });
}

const columns = ["size", "thumb", "index", "middle", "ring", "little"] as const;

export default async function SizeGuidePage() {
  const c = await getContent("sizeGuidePage");
  return (
    <Section>
      <Breadcrumbs items={[{ name: "Size guide", path: "/size-guide" }]} />
      <ContentHeading as="h1" content={c} />
      <div className="grid gap-10 md:grid-cols-2">
        <ol className="space-y-5">{c.steps.map((s, i) => <li key={s.text} className="flex gap-4 text-lg leading-snug"><span className="text-soft">{i + 1}</span>{s.text}</li>)}</ol>
        <Card className="gap-3 rounded-2xl bg-muted p-4 text-base ring-0 sm:p-6">
          <CardTitle className="text-xl font-normal tracking-tight"><h2>{c.tableTitle}</h2></CardTitle>
          <Table className="text-sm">
            <TableHeader><TableRow>{columns.map((h) => <TableHead key={h} className="capitalize">{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{c.sizes.map((row) => <TableRow key={row.size}>{columns.map((k) => <TableCell key={k} className="py-3 tabular-nums">{row[k]}</TableCell>)}</TableRow>)}</TableBody>
          </Table>
          <p className="text-sm text-muted-foreground">{c.note}</p>
        </Card>
      </div>
      <LinkButton href="/shop" className="mt-10">Shop nails</LinkButton>
    </Section>
  );
}
