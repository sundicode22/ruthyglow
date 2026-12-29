import { Call02Icon, Clock01Icon, Facebook01Icon, InstagramIcon, Location01Icon, Mail01Icon, TiktokIcon, WhatsappIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Icon } from "@/components/shared/icon";
import { LogoFull } from "@/components/shared/logo-mark";
import { whatsappLink } from "@/lib/whatsapp";
import { getContent } from "@/features/content/server/queries";
import { getSettings } from "@/features/settings/server/queries";
import { SubscribeForm } from "@/features/messages/components/subscribe-form";

const columns = [
  {
    title: "Studio",
    links: [["Services", "/services"], ["Book a visit", "/book"], ["Gallery", "/gallery"], ["About us", "/about"], ["Contact", "/contact"]],
  },
  {
    title: "Shop",
    links: [["All nails", "/shop"], ["Pre-orders", "/pre-orders"], ["Size guide", "/size-guide"], ["Delivery and returns", "/delivery-returns"], ["Questions", "/faq"]],
  },
];

export async function Footer() {
  const [s, c] = await Promise.all([getSettings(), getContent("footer")]);
  const socials = [
    { icon: InstagramIcon, href: s.instagram, label: "Instagram" },
    { icon: TiktokIcon, href: s.tiktok, label: "TikTok" },
    { icon: Facebook01Icon, href: s.facebook, label: "Facebook" },
    { icon: WhatsappIcon, href: s.whatsapp && whatsappLink(s.whatsapp, "Hello RuthyGlow!"), label: "WhatsApp" },
  ].filter((x) => x.href);
  const contact = [
    { icon: Call02Icon, text: s.phone || s.whatsapp },
    { icon: Mail01Icon, text: s.email },
    { icon: Location01Icon, text: [s.address, s.city, s.city || s.address ? s.country : ""].filter(Boolean).join(", ") },
    { icon: Clock01Icon, text: "See opening hours", href: "/contact" },
  ].filter((x) => x.text);

  return (
    <footer className="mx-4 mt-6 mb-4 grid sm:mx-8 sm:mb-8 print:hidden gap-8 rounded-2xl bg-panel p-3 lg:grid-cols-[1.1fr_1fr_1fr]">
      <div className="flex min-h-64 flex-col justify-between rounded-xl bg-panel-deep p-6">
        <div>
          <LogoFull className="h-12 w-auto max-w-full" />
          <p className="mt-4 text-lg leading-snug">
            {c.line1}
            <br />
            {c.line2}
          </p>
        </div>
        <ul className="mt-8 flex gap-2">
          {socials.map((social) => (
            <li key={social.label}>
              <a href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} className="grid size-11 place-items-center rounded-full border border-foreground transition-colors hover:bg-foreground hover:text-background">
                <Icon icon={social.icon} className="size-5" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <nav aria-label="Footer" className="grid grid-cols-2 gap-6 px-3 lg:pt-6">
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="mb-3 text-lg">{column.title}</h2>
            <ul className="text-sm text-foreground/75">
              {column.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="inline-block py-1.5 hover:text-foreground hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="flex flex-col justify-between gap-6 px-3 pb-4 lg:pt-6 lg:pr-4">
        <div>
          <h2 className="mb-3 text-lg">{c.subscribeTitle}</h2>
          <SubscribeForm />
          <ul className="mt-5 space-y-2 text-sm">
            {contact.map((c) => (
              <li key={c.text} className="flex items-start gap-2.5">
                <Icon icon={c.icon} className="mt-px size-4 shrink-0" />
                {c.href ? <Link href={c.href} className="hover:underline">{c.text}</Link> : c.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex gap-5 text-sm">
          <Link href="/privacy" className="hover:underline">Privacy policy</Link>
          <Link href="/terms" className="hover:underline">Terms and conditions</Link>
        </div>
      </div>
    </footer>
  );
}
