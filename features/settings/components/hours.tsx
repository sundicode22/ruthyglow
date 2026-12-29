import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { WEEKDAYS } from "@/lib/constants";
import type { StoreSettings } from "@/server/db/schema";

export const Hours = ({ hours }: { hours: StoreSettings["hours"] }) => (
  <Table className="text-base">
    <TableBody>
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const h = hours[d];
        return (
          <TableRow key={d} className="border-foreground/10 hover:bg-transparent">
            <TableCell className="px-0 py-2">{WEEKDAYS[d]}</TableCell>
            <TableCell className="px-0 py-2 text-right tabular-nums">{h ? `${h.open} to ${h.close}` : "Closed"}</TableCell>
          </TableRow>
        );
      })}
    </TableBody>
  </Table>
);
