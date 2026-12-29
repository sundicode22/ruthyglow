import Link from "next/link";
import { getContent } from "@/features/content/server/queries";

export async function Announcement() {
  const c = await getContent("announcement");
  if (!c.visible) return null;
  return (
    <aside aria-label="Announcement" className="px-4 pt-3 pb-1 text-center text-sm print:hidden">
      {c.text} {c.button && <Link href={c.href} className="whitespace-nowrap underline underline-offset-4">{c.button}</Link>}
    </aside>
  );
}
