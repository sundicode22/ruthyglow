import { z } from "zod";
import { isPhotoUrl } from "@/lib/image";

/**
 * Every text and photo on the public pages that is not a product, service, review or setting.
 * `defaults` is used until someone edits the section in the dashboard. The dashboard form, the
 * server check and the TypeScript types all come from this one list.
 */
export type Field =
  | { name: string; label: string; type: "text" | "textarea" | "markdown" | "image" | "link" | "toggle"; hint?: string; optional?: boolean }
  | { name: string; label: string; type: "select"; options: readonly string[] }
  | { name: string; label: string; type: "list"; item: Field[]; max: number; itemLabel: string };

const text = (name: string, label: string, extra: { optional?: boolean; hint?: string } = {}): Field => ({ name, label, type: "text", ...extra });
const area = (name: string, label: string, extra: { optional?: boolean; hint?: string } = {}): Field => ({ name, label, type: "textarea", ...extra });
const image = (name: string, label = "Photo"): Field => ({ name, label, type: "image" });
const link = (name: string, label: string): Field => ({ name, label, type: "link", hint: "/shop, or a full https:// address" });
const visible: Field = { name: "visible", label: "Show this section", type: "toggle" };
const heading = [text("label", "Small label", { optional: true }), text("title", "Title"), text("muted", "Grey second line", { optional: true }), area("text", "Short text", { optional: true })];
const seo = [text("seoTitle", "Search title", { hint: "What Google shows. About 60 characters." }), area("seoDescription", "Search description", { hint: "About 150 characters." })];
export const FEATURE_ICONS = ["heart", "brush", "shield", "clock", "sparkles", "gift", "calendar", "truck", "star", "ruler"] as const;
const icon: Field = { name: "icon", label: "Icon", type: "select", options: FEATURE_ICONS };

type Definition = { page: string; label: string; fields: Field[]; defaults: Record<string, unknown> };
const define = <const D extends string, T extends Record<string, unknown>>(page: D, label: string, fields: Field[], defaults: T) => ({ page, label, fields, defaults });

export const contentRegistry = {
  announcement: define("Home", "Announcement bar", [visible, text("text", "Text"), text("button", "Link text", { optional: true }), link("href", "Link")], {
    visible: true, text: "New limited sets are open for pre-order.", button: "See pre-orders", href: "/pre-orders",
  }),
  hero: define("Home", "Top of the page", [
    text("line1", "Title, line 1"), text("line2", "Title, line 2"), text("muted", "Title, grey line"), area("text", "Short text"),
    text("primaryLabel", "Main button"), link("primaryHref", "Main button link"), text("secondaryLabel", "Second button"), link("secondaryHref", "Second button link"),
    image("image"), text("imageAlt", "What the photo shows"), text("overlay1", "Text on the photo, line 1"), text("overlay2", "Text on the photo, line 2"), ...seo,
  ], {
    line1: "Nail your style,", line2: "bold designs,", muted: "perfect just for you!",
    text: "Book a set at the studio, or order ready-made nails and wear them today. Every design is made by hand.",
    primaryLabel: "Book now", primaryHref: "/book", secondaryLabel: "Shop nails", secondaryHref: "/shop",
    image: "/images/hero-zebra.jpg", imageAlt: "A hand with zebra-print nails on bright yellow and blue", overlay1: "We are here", overlay2: "for your nails.",
    seoTitle: "RuthyGlow | Nail studio, nail art and press-on nails",
    seoDescription: "Nail art, gel, extensions and nail care at the RuthyGlow studio, plus ready-made press-on nails to buy or pre-order online.",
  }),
  homeServices: define("Home", "Services", [visible, ...heading, text("button", "Button")], {
    visible: true, label: "Services", title: "Elevate your nail game", muted: "with our expert services", text: "Healthy nails, comfort and a finish you will love, at every visit.", button: "See more",
  }),
  homeSteps: define("Home", "How it works", [visible, ...heading, { name: "steps", label: "Steps", type: "list", max: 4, itemLabel: "Step", item: [icon, text("title", "Title"), area("text", "Text")] }], {
    visible: true, label: "How it works", title: "From idea to nails", muted: "in three easy steps", text: "",
    steps: [
      { icon: "calendar", title: "Pick your time", text: "Choose a service and a free time. It takes less than a minute." },
      { icon: "brush", title: "Share your idea", text: "Send a photo, a colour or a mood. We plan the design with you." },
      { icon: "sparkles", title: "Leave glowing", text: "Sit back while we work, then show them off." },
    ],
  }),
  homeShop: define("Home", "Ready-made nails", [visible, ...heading, text("button", "Button")], {
    visible: true, label: "Ready-made nails", title: "Salon nails,", muted: "on in ten minutes", text: "Hand-painted press-on sets in your size, with everything you need in the box.", button: "See all nails",
  }),
  homeCollections: define("Home", "Collections", [visible, ...heading], {
    visible: true, label: "Collections", title: "Find your mood,", muted: "then find your set", text: "",
  }),
  homePreorder: define("Home", "Pre-order banner", [visible, text("label", "Small label"), text("button", "Button"), text("secondButton", "Second button")], {
    visible: true, label: "Pre-order", button: "Reserve this set", secondButton: "All pre-orders",
  }),
  homeWhy: define("Home", "Why choose us", [visible, ...heading, image("image"), text("imageAlt", "What the photo shows"), { name: "features", label: "Reasons", type: "list", max: 6, itemLabel: "Reason", item: [icon, text("title", "Title"), area("text", "Text")] }], {
    visible: true, label: "Why RuthyGlow", title: "Beautiful nails", muted: "that stay healthy", text: "", image: "/images/gel-care.jpg", imageAlt: "A technician in blue gloves shaping a nail",
    features: [
      { icon: "heart", title: "Healthy nails first", text: "We prep gently and tell you when your nails need a break." },
      { icon: "shield", title: "Clean tools", text: "Metal tools are cleaned and disinfected between clients." },
      { icon: "brush", title: "Painted by hand", text: "Every design is drawn for you, not printed or stamped." },
      { icon: "clock", title: "No waiting in line", text: "Visits are by appointment, so your time is yours." },
    ],
  }),
  homeKit: define("Home", "What is in the box", [visible, ...heading, image("image"), text("imageAlt", "What the photo shows"), { name: "items", label: "In the box", type: "list", max: 8, itemLabel: "Item", item: [text("title", "Item"), text("text", "Detail")] }, text("button", "Button"), link("href", "Button link")], {
    visible: true, label: "In the box", title: "Everything you need", muted: "to put them on at home", text: "", image: "/images/filing-smile.jpg", imageAlt: "A smiling woman filing her nails at home",
    items: [{ title: "10 nails", text: "In your size" }, { title: "Glue and tabs", text: "For one day or two weeks" }, { title: "File", text: "To adjust the shape" }, { title: "Prep pad", text: "So they hold well" }],
    button: "Find your size", href: "/size-guide",
  }),
  homeGallery: define("Home", "Gallery", [visible, ...heading, text("button", "Button")], {
    visible: true, label: "Gallery", title: "Step into nail art magic", muted: "Explore our creations", text: "Prints, chrome, French tips and tiny flowers. Find the set you want next.", button: "Open gallery",
  }),
  homeReviews: define("Home", "Reviews", [visible, ...heading], { visible: true, label: "Testimonials", title: "Real reviews,", muted: "stunning results", text: "" }),
  homeFaq: define("Home", "Questions", [visible, ...heading, text("button", "Button")], {
    visible: true, label: "Questions", title: "Good to know", muted: "before you book", text: "Questions marked “Show on the home page” appear here.", button: "All questions",
  }),
  homeVisit: define("Home", "Visit us", [visible, ...heading, image("image"), text("imageAlt", "What the photo shows"), text("button", "Button")], {
    visible: true, label: "Visit us", title: "Come and see us", muted: "we saved you a seat", text: "", image: "/images/salon-colours.jpg", imageAlt: "A client choosing a nail colour at the salon", button: "Book a visit",
  }),
  homeClosing: define("Home", "Closing banner", [visible, text("title", "Title"), text("muted", "Grey second line"), area("text", "Short text"), text("primaryLabel", "Main button"), link("primaryHref", "Main button link"), text("secondaryLabel", "Second button"), link("secondaryHref", "Second button link")], {
    visible: true, title: "Ready to glow?", muted: "Your next set is waiting", text: "Book a visit, or have your nails delivered.", primaryLabel: "Book now", primaryHref: "/book", secondaryLabel: "Shop nails", secondaryHref: "/shop",
  }),

  servicesPage: define("Services", "Page", [...heading, text("button", "Button"), ...seo], {
    label: "Services", title: "Everything your nails need,", muted: "with clear prices", text: "Choose a service, pick a time that suits you, and we will be ready for you.", button: "Book now",
    seoTitle: "Nail services and prices", seoDescription: "Gel and acrylic extensions, custom nail art, manicures, pedicures and bridal nails. See prices and times, then book online.",
  }),
  bookPage: define("Services", "Booking page", [...heading, area("policy", "Cancellation note"), ...seo], {
    label: "Book", title: "Pick your time,", muted: "we do the rest", text: "", policy: "You can cancel free of charge up to 24 hours before.",
    seoTitle: "Book a nail appointment", seoDescription: "Choose a service, pick a free time and book your visit to the RuthyGlow nail studio in under a minute.",
  }),
  shopPage: define("Shop", "Page", [...heading, ...seo], {
    label: "Shop", title: "Ready-made nails,", muted: "painted by hand", text: "Every set comes in your size with glue, tabs and a file. Wear it, keep it, wear it again.",
    seoTitle: "Shop press-on nails", seoDescription: "Hand-painted, reusable press-on nails in your size. Order online, pay with Mobile Money and have them delivered.",
  }),
  productInfo: define("Shop", "Help on product pages", [{ name: "items", label: "Topics", type: "list", max: 8, itemLabel: "Topic", item: [text("title", "Title"), area("text", "Text")] }], {
    items: [
      { title: "How to put them on", text: "Wash and dry your hands, push back your cuticles and lightly buff each nail. Wipe with the prep pad. Match a size to each finger, add glue or a tab, then press for 20 seconds." },
      { title: "How to take them off and reuse them", text: "Soak your hands in warm, soapy water for 10 to 15 minutes and lift gently from the sides. Never pull. Clean off the old glue and keep the set in its box for next time." },
      { title: "Delivery", text: "Delivery costs {deliveryFee}. Collecting at the studio is free." },
    ],
  }),
  preordersPage: define("Shop", "Pre-orders page", [...heading, text("stepsTitle", "Steps title"), { name: "steps", label: "Steps", type: "list", max: 5, itemLabel: "Step", item: [text("title", "Title"), area("text", "Text")] }, area("empty", "Text when there are no pre-orders"), ...seo], {
    label: "Pre-orders", title: "Be first in line", muted: "for the next drop", text: "Small runs, made to order. Reserve yours before the places are gone.", stepsTitle: "How pre-orders work",
    steps: [
      { title: "Reserve your set", text: "Choose your size and pay the deposit shown. Each run has a limited number of places." },
      { title: "We paint it", text: "Your set is made by hand. We message you when it is ready." },
      { title: "Pay the rest and receive it", text: "Pay what is left, then collect your nails at the studio or have them delivered." },
    ],
    empty: "There is nothing to pre-order right now. The next drop is on its way.",
    seoTitle: "Pre-order limited press-on nails", seoDescription: "Reserve limited, hand-painted press-on sets before they are made. Pay a deposit now and the rest before delivery.",
  }),
  sizeGuidePage: define("Shop", "Size guide", [...heading, { name: "steps", label: "Steps", type: "list", max: 8, itemLabel: "Step", item: [area("text", "Text")] }, text("tableTitle", "Table title"), { name: "sizes", label: "Sizes", type: "list", max: 10, itemLabel: "Size", item: [text("size", "Size"), text("thumb", "Thumb"), text("index", "Index"), text("middle", "Middle"), text("ring", "Ring"), text("little", "Little")] }, area("note", "Note under the table"), ...seo], {
    label: "Size guide", title: "Find your size", muted: "in two minutes", text: "You need clear tape, a pen and a ruler.",
    steps: [{ text: "Put a piece of clear tape across the widest part of your nail." }, { text: "Mark both edges of the nail on the tape with a pen." }, { text: "Stick the tape on a ruler and read the width in millimetres." }, { text: "Repeat for each finger, then compare with the table." }],
    tableTitle: "Nail width in millimetres",
    sizes: [
      { size: "XS", thumb: "14", index: "10", middle: "11", ring: "10", little: "8" }, { size: "S", thumb: "15", index: "11", middle: "12", ring: "11", little: "9" },
      { size: "M", thumb: "16", index: "12", middle: "13", ring: "12", little: "10" }, { size: "L", thumb: "18", index: "13", middle: "14", ring: "13", little: "11" },
    ],
    note: "Between two sizes? Take the larger one and file the sides. If your fingers fit different sizes, write your measurements in the note at checkout.",
    seoTitle: "Press-on nail size guide", seoDescription: "Measure your nails at home with tape and a ruler, then find your press-on size from XS to L.",
  }),
  galleryPage: define("Other pages", "Gallery", [...heading, text("button", "Button"), ...seo], {
    label: "Gallery", title: "Step into nail art magic", muted: "Explore our creations", text: "Saw something you like? Book it and mention the name of the set.", button: "Book now",
    seoTitle: "Nail art gallery and ideas", seoDescription: "Nail art ideas for your next set: French tips, chrome, prints, bridal flowers and long extensions.",
  }),
  aboutPage: define("Other pages", "About us", [...heading, image("image1", "Large photo"), text("image1Alt", "What the large photo shows"), image("image2", "Small photo"), text("image2Alt", "What the small photo shows"), text("storyTitle", "Story title"), text("storyMuted", "Story, grey line"), { name: "story", label: "Story", type: "markdown" }, { name: "values", label: "What you care about", type: "list", max: 6, itemLabel: "Value", item: [text("title", "Title"), area("text", "Text")] }, ...seo], {
    label: "About us", title: "A small studio", muted: "with big ideas for your nails", text: "", image1: "/images/care-salon.jpg", image1Alt: "A smiling client having her nails done at the salon", image2: "/images/studio-green.jpg", image2Alt: "A woman showing her patterned nails",
    storyTitle: "Two ways to wear RuthyGlow", storyMuted: "in the chair, or at home",
    story: "At the studio we do extensions, gel, nail art and nail care by appointment, so nobody waits in line and nobody is rushed.\n\nFor the days you cannot come in, we make press-on sets with the same products and the same hands. Order one that is ready, or reserve a place in the next limited run.",
    values: [
      { title: "Healthy nails first", text: "We prep gently and tell you when your nails need a break, even if it means a simpler set." },
      { title: "Your idea, painted by hand", text: "We start from your photo, outfit or mood and draw the design with you before any polish goes on." },
      { title: "Clean tools, every time", text: "Metal tools are cleaned and disinfected between clients, and files are changed." },
    ],
    seoTitle: "About the studio", seoDescription: "RuthyGlow is a nail studio and a maker of hand-painted press-on nails. See how we work and what we care about.",
  }),
  contactPage: define("Other pages", "Contact", [...heading, ...seo], {
    label: "Contact", title: "Say hello,", muted: "ask us anything", text: "", seoTitle: "Contact and opening hours", seoDescription: "Opening hours, address and WhatsApp for the RuthyGlow nail studio. Send us a question and we will reply.",
  }),
  faqPage: define("Other pages", "Questions", [...heading, { name: "items", label: "Questions", type: "list", max: 40, itemLabel: "Question", item: [text("group", "Group"), text("question", "Question"), area("answer", "Answer"), { name: "home", label: "Show on the home page", type: "toggle" }] }, ...seo], {
    label: "Questions", title: "Good to know", muted: "before you book or order", text: "Did not find your answer?",
    items: [
      { group: "Booking", question: "How do I book a visit?", answer: "Open the booking page, choose a service and pick a free time. Your booking is saved right away and we confirm it.", home: true },
      { group: "Booking", question: "Can I cancel or change my time?", answer: "You can cancel from your booking page up to 24 hours before. After that, or to move your time, message us on WhatsApp.", home: true },
      { group: "Booking", question: "Do I pay when I book?", answer: "If a deposit is needed, the booking page shows it before you confirm. You pay the rest at the studio.", home: false },
      { group: "Ready-made nails", question: "Which size should I choose?", answer: "Measure the widest part of each nail and compare it with our size guide. If you are between two sizes, take the larger one and file the sides.", home: true },
      { group: "Ready-made nails", question: "How long do press-on nails last?", answer: "With glue and good prep, most people wear them for one to two weeks. With adhesive tabs, plan for one to three days.", home: true },
      { group: "Ready-made nails", question: "Can I wear them again?", answer: "Yes. Soak them off gently, clean off the old glue and keep them in the box.", home: false },
      { group: "Orders and payment", question: "How do pre-orders work?", answer: "You reserve a set before it is made. The product page shows the deposit and the date we expect to ship. You pay the rest before delivery.", home: false },
      { group: "Orders and payment", question: "How do I pay?", answer: "Pay at checkout with MTN MoMo or Orange Money. You get a receipt as soon as your payment is confirmed.", home: true },
      { group: "Orders and payment", question: "Do you deliver?", answer: "Yes. Delivery costs {deliveryFee}. You can also collect your order at the studio for free.", home: false },
    ],
    seoTitle: "Questions about booking, press-ons and delivery", seoDescription: "How to book, how long press-on nails last, how pre-orders and deposits work, and how to pay.",
  }),
  checkoutPage: define("Checkout and receipts", "Checkout", [text("title", "Title"), text("muted", "Grey second line", { optional: true }), text("payTitle", "Mobile Money option"), area("payText", "Mobile Money text"), text("whatsappTitle", "WhatsApp option"), area("whatsappText", "WhatsApp text"), area("reassurance", "Note under the pay button")], {
    title: "Almost yours", muted: "just a few details", payTitle: "Mobile Money", payText: "Pay now with MTN MoMo or Orange Money", whatsappTitle: "Arrange on WhatsApp", whatsappText: "We open a chat with your order written out, and agree payment there",
    reassurance: "Payments are handled by Fapshi. We never see your Mobile Money PIN.",
  }),
  receipt: define("Checkout and receipts", "Receipt", [text("thanks", "Thank-you line"), area("note", "Small print")], {
    thanks: "Thank you for choosing RuthyGlow.", note: "Keep this receipt. Show it when you collect your order or arrive for your visit.",
  }),
  emails: define("Checkout and receipts", "Emails", [
    text("orderSubject", "Order received: subject", { hint: "{ref} is replaced with the order number" }), area("orderText", "Order received: text"),
    text("receiptSubject", "Receipt: subject"), area("receiptText", "Receipt: text"),
    text("bookingSubject", "Booking received: subject"), area("bookingText", "Booking received: text"),
    text("bookingConfirmedSubject", "Booking confirmed: subject"), area("bookingConfirmedText", "Booking confirmed: text"),
    text("shippedSubject", "Order on its way: subject"), area("shippedText", "Order on its way: text"),
    text("cancelledSubject", "Cancelled: subject"), area("cancelledText", "Cancelled: text"),
  ], {
    orderSubject: "We have your order {ref}", orderText: "Thank you for your order. We have saved it and set your items aside.",
    receiptSubject: "Your receipt for {ref}", receiptText: "We received your payment. Thank you! Here is your receipt.",
    bookingSubject: "We have your booking {ref}", bookingText: "Your time is saved. We will let you know as soon as it is confirmed.",
    bookingConfirmedSubject: "Your visit is confirmed, {ref}", bookingConfirmedText: "Your visit is confirmed. We look forward to seeing you.",
    shippedSubject: "Your order {ref} is on its way", shippedText: "Good news: your nails have left the studio.",
    cancelledSubject: "{ref} was cancelled", cancelledText: "This was cancelled. If that is a surprise, reply to this email and we will help.",
  }),
  accountPages: define("Other pages", "Sign-in pages", [text("signInTitle", "Sign in"), text("signInMuted", "Sign in, grey line"), image("signInImage", "Sign-in photo"), text("signUpTitle", "Create account"), text("signUpMuted", "Create account, grey line"), image("signUpImage", "Create account photo")], {
    signInTitle: "Welcome back,", signInMuted: "good to see you", signInImage: "/images/pink-portrait.jpg", signUpTitle: "Join RuthyGlow,", signUpMuted: "and book faster", signUpImage: "/images/pastel-portrait.jpg",
  }),
  footer: define("Other pages", "Footer", [text("line1", "Line 1"), text("line2", "Line 2", { optional: true }), text("subscribeTitle", "Subscribe title")], {
    line1: "Making your nails gorgeous", line2: "for every single moment.", subscribeTitle: "Subscribe",
  }),
  deliveryPage: define("Policies", "Delivery and returns", [...heading, { name: "body", label: "Text", type: "markdown", hint: "{deliveryFee} and {freeDeliveryFrom} are filled in from settings" }, ...seo], {
    label: "Delivery", title: "Getting your nails", muted: "to you", text: "",
    body: "## Delivery\nDelivery costs {deliveryFee}, and is free for orders from {freeDeliveryFrom}. We agree the day and time with you.\n\n## Pick-up\nCollect your order at the studio for free. We message you when it is ready.\n\n## Pre-orders\nPre-orders are delivered after the date shown on the product page. If your order has both ready sets and pre-orders, tell us in the note if you want them separately.\n\n## Problems and returns\nIf a set arrives damaged, or is not what you ordered, send us a photo on WhatsApp within 48 hours and we will put it right. For hygiene reasons we cannot take back sets that have been opened and worn.",
    seoTitle: "Delivery and returns", seoDescription: "Delivery prices, studio pick-up, and what to do if something is wrong with your nails.",
  }),
  privacyPage: define("Policies", "Privacy policy", [...heading, { name: "body", label: "Text", type: "markdown" }, ...seo], {
    label: "Privacy", title: "Your information,", muted: "and how we use it", text: "",
    body: "## What we keep\n- Your name, phone number, email and address when you order, book or write to us.\n- Your orders, bookings and payments, so we can prepare them and help you later.\n- Your account details if you sign up. Passwords are stored in a scrambled form we cannot read. If you continue with Google, we receive your name, email and profile photo from Google.\n\n## Page visits\nWe count which pages are visited, the kind of device and the site you came from. We do not use tracking cookies, and we do not store your IP address. Visitors are counted with a code that changes every day.\n\n## Who else sees it\nFapshi, when you pay with Mobile Money. Resend, which sends our emails. WhatsApp, when you choose to message us there. Your delivery person, who receives your name, phone and address. We do not sell your information.\n\n## Your choices\nAsk us to show, correct or delete your information through the contact page.",
    seoTitle: "Privacy policy", seoDescription: "What information RuthyGlow keeps, why, and how to have it removed.",
  }),
  termsPage: define("Policies", "Terms and conditions", [...heading, { name: "body", label: "Text", type: "markdown" }, ...seo], {
    label: "Terms", title: "The terms,", muted: "kept simple", text: "",
    body: "## Bookings\nYour booking holds a time for you. Please cancel at least 24 hours before if you cannot come. Prices marked “From” depend on the design, and we agree the final price with you before we start.\n\n## Orders\nAn order reserves your items. If an online payment is not completed within 24 hours, the order is cancelled and the items go back on sale. Prices are in FCFA.\n\n## Pre-orders\nThe ship date is our best estimate. If it changes, we will tell you. The rest of the price is due before delivery or pick-up.\n\n## Allergies\nNail products and glue can cause a reaction for some people. Tell us about any allergy before your visit, and stop using a product if your skin reacts.",
    seoTitle: "Terms and conditions", seoDescription: "The terms for booking a visit, ordering and pre-ordering nails from RuthyGlow.",
  }),
} satisfies Record<string, Definition>;

export type ContentKey = keyof typeof contentRegistry;
export type Content<K extends ContentKey> = (typeof contentRegistry)[K]["defaults"];
export type ContentMap = { [K in ContentKey]: Content<K> };
export const contentKeys = Object.keys(contentRegistry) as ContentKey[];

/** Saved values on top of the defaults, so a field added later still has a value. */
export const withDefaults = <K extends ContentKey>(key: K, saved: unknown): Content<K> => ({
  ...contentRegistry[key].defaults,
  ...(saved as object | null),
}) as Content<K>;

export class ContentError extends Error {}

/** What is wrong with one text, photo, link or choice, or null when it is fine. */
function problemWith(field: Exclude<Field, { type: "toggle" | "list" }>, value: string) {
  if (field.type === "select") return field.options.includes(value) ? null : `${field.label}: choose one from the list`;
  const limit = field.type === "markdown" ? 20000 : field.type === "textarea" ? 1500 : field.type === "image" ? 300 : 200;
  if (value.length > limit) return `${field.label} is too long. Use up to ${limit} characters`;
  if (field.type === "image") return isPhotoUrl(value) ? null : `${field.label}: upload a photo`;
  if (!value) return field.optional ? null : `${field.label} cannot be empty`;
  if (field.type === "link" && !/^(\/(?![/\\])|https:\/\/)/.test(value)) return `${field.label} must start with / or https://`;
  return null;
}

type Section = Record<string, unknown>;
function fieldSchema(field: Field): z.ZodType {
  if (field.type === "toggle") return z.unknown().transform((v) => v === true);
  if (field.type === "list") return z.array(contentSchema(field.item), { error: `${field.label} is missing` }).max(field.max, `${field.label}: add up to ${field.max}`);
  return z.string({ error: `${field.label} is missing` }).trim().superRefine((value, ctx) => {
    const message = problemWith(field, value);
    if (message) ctx.addIssue({ code: "custom", message });
  });
}
/** The rules of a section, used by the dashboard form and by the server. Unknown fields are dropped. */
export const contentSchema = (fields: Field[]): z.ZodType<Section, Section> => z.object(Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)])));

/** Checks a submitted section. The error says which item of a list it is about. */
export function cleanContent(fields: Field[], input: unknown): Section {
  const result = contentSchema(fields).safeParse(input);
  if (result.success) return result.data;
  const { path, message } = result.error.issues[0];
  const list = fields.find((f) => f.name === path[0]);
  throw new ContentError(list?.type === "list" && typeof path[1] === "number" ? `${list.itemLabel} ${path[1] + 1}, ${message}` : message);
}
