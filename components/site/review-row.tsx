import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";

/** One line of the final check, with a way back to change it. */
export const ReviewRow = ({ label, lines, onChange }: { label: string; lines: (string | null | false)[]; onChange: () => void }) => (
  <Item variant="outline" className="items-start rounded-2xl p-4">
    <ItemContent>
      <ItemDescription className="text-sm">{label}</ItemDescription>
      {lines.filter(Boolean).map((l) => <ItemTitle key={String(l)} className="line-clamp-none text-base font-normal wrap-anywhere">{l}</ItemTitle>)}
    </ItemContent>
    <ItemActions><Button type="button" variant="ghost" size="pill" className="h-9 px-3 underline underline-offset-4" onClick={onChange}>Change<span className="sr-only"> {label.toLowerCase()}</span></Button></ItemActions>
  </Item>
);
