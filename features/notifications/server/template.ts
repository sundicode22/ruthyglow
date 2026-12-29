import { siteName, siteUrl } from "@/lib/site";

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export type EmailContent = {
  title: string;
  text: string;
  /** Bigger panel with label and value pairs. */
  rows?: [string, string][];
  total?: [string, string];
  button?: { label: string; href: string };
  footer?: string;
};

const font = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif";

/** One layout for every email. Tables and inline styles, because email apps need them. */
export function renderEmail({ title, text, rows = [], total, button, footer }: EmailContent) {
  const line = ([label, value]: [string, string], big = false) =>
    `<tr><td style="padding:${big ? "14px 0 0" : "6px 0"};${big ? "border-top:1px solid #a9bbe0;font-size:18px;" : "font-size:14px;color:#4a4a4a;"}vertical-align:top">${escape(label)}</td><td align="right" style="padding:${big ? "14px 0 0" : "6px 0 6px 16px"};${big ? "border-top:1px solid #a9bbe0;font-size:18px;" : "font-size:14px;"}color:#171717;vertical-align:top">${escape(value)}</td></tr>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title></head>
<body style="margin:0;background:#ffffff;${font};color:#171717"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px"><tr><td style="padding:32px 28px">
<a href="${siteUrl}"><img src="${siteUrl}/logo-email.png" width="195" height="36" alt="${siteName}" style="display:block;border:0"></a>
<h1 style="margin:32px 0 12px;font-size:28px;line-height:1.15;font-weight:400;letter-spacing:-0.5px">${escape(title)}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.55;color:#4a4a4a">${escape(text).replace(/\n/g, "<br>")}</p>
${rows.length || total ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#d9e4fb;border-radius:16px"><tr><td style="padding:18px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map((r) => line(r)).join("")}${total ? line(total, true) : ""}</table></td></tr></table>` : ""}
${button ? `<p style="margin:24px 0 0"><a href="${escape(button.href)}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;border-radius:999px;padding:13px 24px;font-size:15px">${escape(button.label)}</a></p>` : ""}
${footer ? `<p style="margin:28px 0 0;font-size:13px;line-height:1.5;color:#6b6b6b">${escape(footer)}</p>` : ""}
</td></tr></table></td></tr></table></body></html>`;
  const plain = [title, "", text, "", ...rows.map(([a, b]) => `${a}: ${b}`), ...(total ? [`${total[0]}: ${total[1]}`] : []), ...(button ? ["", `${button.label}: ${button.href}`] : []), ...(footer ? ["", footer] : [])].join("\n");
  return { html, text: plain };
}
