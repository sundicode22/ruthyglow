import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

/** Adds starter content to empty tables only, so running it again never overwrites real data. */
async function main() {
  const { db, schema } = await import("@/server/db");
  const { auth } = await import("@/server/auth");
  const { eq } = await import("drizzle-orm");
  const { slugify } = await import("@/lib/format");
  const { defaultSettings } = await import("@/features/settings/server/service");
  const img = (name: string) => `/images/${name}.jpg`;
  const isEmpty = async (table: Parameters<typeof db.$count>[0]) => (await db.$count(table)) === 0;

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const existing = await db.query.user.findFirst({ where: eq(schema.user.email, ADMIN_EMAIL.toLowerCase()) });
    if (!existing) {
      const { user } = await auth.api.signUpEmail({
        body: { name: "RuthyGlow Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      });
      await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, user.id));
      console.log(`Admin created: ${ADMIN_EMAIL}`);
    }
  } else console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin created");

  await db.insert(schema.setting).values({ key: "store", value: defaultSettings }).onConflictDoNothing();

  if (await isEmpty(schema.service)) {
    const s = (
      name: string, group: string, image: string, price: number, durationMinutes: number, priceFrom: boolean,
      featured: boolean, summary: string, description: string, includes: string[],
    ) => ({ name, slug: slugify(name), group, image: img(image), price, durationMinutes, priceFrom, featured, summary, description, includes });
    await db.insert(schema.service).values(
      [
        s("Gel & Acrylic Extensions", "Extensions", "peach-long", 20000, 120, true, true,
          "Added length in the shape you like, built to last.",
          "We build your length with gel or acrylic, then shape, file and finish it. Pick almond, coffin, square or stiletto, and leave with nails that feel light and look natural from the side.",
          ["Nail prep and cuticle care", "Tips or sculpted forms", "Shape and length of your choice", "One gel colour"]),
        s("Custom Nail Art", "Nail art", "nail-circle", 15000, 90, true, true,
          "Hand-painted designs made around your idea.",
          "Bring a photo, a colour or just a mood. We sketch the set with you, then paint it by hand: lines, prints, chrome, stones and 3D details.",
          ["Design chat before we start", "Gel base and top coat", "Hand-painted art on up to ten nails"]),
        s("Nail Care & Spa Treatment", "Care", "care-salon", 10000, 60, false, true,
          "A calm hour for tired hands.",
          "Soak, exfoliate, tidy and massage. A good choice between sets, when your natural nails need a rest.",
          ["Warm soak and scrub", "Cuticle care", "Hand massage", "Strengthening coat"]),
        s("Bridal & Event Nails", "Nail art", "bridal", 25000, 120, true, true,
          "A set planned to match the dress and the day.",
          "We plan the set with you ahead of time, match it to your outfit and finish it so it holds through the whole event.",
          ["Design consultation", "Extensions or natural overlay", "Stones, pearls or lace detail", "Mini touch-up kit"]),
        s("Classic Gel Manicure", "Care", "care-polish", 8000, 60, false, false,
          "Clean shape, neat cuticles, glossy colour.",
          "The everyday set. We shape, tidy and apply gel colour that stays glossy for up to two weeks.",
          ["Shape and file", "Cuticle care", "One gel colour"]),
        s("Spa Pedicure", "Care", "pedicure-tips", 12000, 75, false, false,
          "Soft heels, tidy toes, fresh colour.",
          "A full foot treatment with soak, scrub, heel care and massage, finished with gel or regular polish.",
          ["Warm soak and scrub", "Heel care", "Foot massage", "Polish or gel colour"]),
        s("Refill & Maintenance", "Extensions", "care-cuticle", 12000, 75, true, false,
          "Keep your extensions fresh between full sets.",
          "We fill the growth, rebalance the shape and refresh the colour. Best every two to three weeks.",
          ["Growth fill", "Shape rebalance", "New gel colour"]),
        s("Safe Removal", "Care", "gel-care", 5000, 45, false, false,
          "Gel, acrylic or press-ons removed without damage.",
          "We take off your old set slowly and finish with oil and a light buff, so your natural nails stay strong.",
          ["Gentle soak-off or filing", "Buff and shape", "Cuticle oil"]),
      ].map((v, sortOrder) => ({ ...v, sortOrder })),
    );
  }

  if (await isEmpty(schema.category)) {
    const cats = await db.insert(schema.category).values(
      [
        { name: "Everyday sets", image: "white-french", description: "Neutral, easy sets you can wear to work, to church and all week." },
        { name: "Statement art", image: "neon-blue", description: "Bold prints and hand-painted art for people who like to be asked about their nails." },
        { name: "Glitter & chrome", image: "silver-frost", description: "Shine, foil and chrome sets for parties and events." },
        { name: "Bold colour", image: "red-long", description: "Strong single colours in long and short shapes." },
      ].map((c, sortOrder) => ({ ...c, slug: slugify(c.name), image: img(c.image), sortOrder })),
    ).returning();
    const cat = Object.fromEntries(cats.map((c) => [c.name, c.id]));
    const shipDate = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

    const p = (
      name: string, category: string, images: string[], price: number, shape: string, length: string, finish: string,
      tagline: string, description: string, extra: Partial<typeof schema.product.$inferInsert> = {},
    ) => ({
      name, slug: slugify(name), categoryId: cat[category], images: images.map(img), price, shape, length, finish,
      tagline, description, ...extra,
    });
    const kit = " Each box has 10 nails in your size, glue, adhesive tabs, a small file and a prep pad.";
    const items = [
      p("Rose Charm", "Everyday sets", ["rose-almond"], 12000, "Almond", "Medium", "Glossy",
        "Dusty rose with one small charm.", "A dusty rose almond set with a tiny charm on one nail. Quiet enough for work, pretty enough for dinner." + kit, { featured: true }),
      p("Gold Dust Nude", "Everyday sets", ["gold-tips"], 10000, "Almond", "Medium", "Foil",
        "Warm nude with fine gold tips.", "A warm nude base with gold at the tips. It goes with every outfit and every ring you own." + kit, { featured: true }),
      p("Red Stiletto", "Bold colour", ["red-long"], 11000, "Stiletto", "Long", "Glossy",
        "One red. No notes.", "A deep, glossy red in a sharp stiletto shape. Two coats deep, with a mirror finish." + kit, { featured: true, compareAtPrice: 13000 }),
      p("White Tip French", "Everyday sets", ["white-french"], 10000, "Almond", "Medium", "Glossy",
        "The French tip, longer.", "A sheer pink base with a bright white tip on a slim almond shape. Always right." + kit, { featured: true }),
      p("Midnight Gloss", "Bold colour", ["black-gloss"], 10000, "Square", "Short", "Glossy",
        "Black, short and shiny.", "A true black with a glassy top coat. Short, neat and easy to type in." + kit),
      p("Emerald Gold", "Glitter & chrome", ["green-gold"], 15000, "Almond", "Long", "Foil",
        "Deep green with gold leaf.", "Emerald nails with gold leaf on two of them, placed by hand." + kit),
      p("Sunny Web", "Statement art", ["web-yellow", "web-sand"], 13000, "Oval", "Short", "Glossy",
        "Bright yellow with fine black lines.", "Sunny yellow nails with thin web lines drawn by hand. A happy set for holidays and long weekends." + kit),
      p("Long Nude", "Everyday sets", ["nude-rings"], 9000, "Almond", "Long", "Glossy",
        "Clean, long, quiet.", "A soft pink nude in a long almond shape. The one you will reorder." + kit),
      p("Ruby Short", "Bold colour", ["ruby-short", "ruby-portrait"], 9000, "Square", "Short", "Glossy",
        "Classic red for short nails.", "A rich ruby gloss made for short nail beds. Neat, strong and low effort." + kit),
      p("Zebra Pop", "Statement art", ["studio-green", "zebra-yellow", "zebra"], 20000, "Oval", "Short", "Glossy",
        "Zebra lines with neon accents.", "Black and white zebra lines broken up by neon yellow and green. Painted to order in small batches." + kit,
        { featured: true, isPreorder: true, preorderShipDate: shipDate, depositPercent: 50 }),
      p("Chrome Heart", "Glitter & chrome", ["chrome-heart"], 22000, "Stiletto", "Long", "Chrome",
        "Extra-long chrome with red hearts.", "Long stiletto nails with chrome lines and small red hearts. Made in one limited run." + kit,
        { isPreorder: true, preorderShipDate: shipDate, depositPercent: 50 }),
      p("Silver Frost", "Glitter & chrome", ["silver-frost"], 17000, "Almond", "Medium", "Glitter",
        "Silver glitter that catches every light.", "Almond nails covered in fine silver glitter. Popular with brides and birthday girls." + kit,
        { isPreorder: true, preorderShipDate: shipDate, depositPercent: 50 }),
    ];
    for (const item of items) {
      const [row] = await db.insert(schema.product).values(item).returning();
      await db.insert(schema.productVariant).values(
        ["XS", "S", "M", "L"].map((size, sortOrder) => ({ productId: row.id, size, sortOrder, stock: item.isPreorder ? 10 : 8 })),
      );
    }
  }

  if (await isEmpty(schema.galleryItem)) {
    await db.insert(schema.galleryItem).values(
      [
        ["Neon Zebra", "Fine lines with neon accents.", "neon-blue", "Nail art"],
        ["Studio Set", "Yellow prints made for the camera.", "studio-green", "Nail art"],
        ["Golden Hour", "Long, warm and glossy.", "golden-long", "Extensions"],
        ["Bride To Be", "Soft pink and white for the big day.", "bridal", "Bridal"],
        ["Hot Pink", "Strong colour for a normal Monday.", "pink-bold", "Gel"],
        ["Red Stiletto", "Sharp shape, deep gloss.", "red-long", "Extensions"],
        ["Purple Tips", "A French tip with purple glitter.", "purple-tips", "Gel"],
        ["Chrome Heart", "Long chrome with small hearts.", "chrome-heart", "Extensions"],
        ["Full Circle", "Friends, and a set for each of them.", "nail-circle", "Nail art"],
        ["Silver Frost", "Fine glitter from base to tip.", "silver-frost", "Bridal"],
        ["Emerald Gold", "Deep green with gold leaf.", "green-gold", "Nail art"],
        ["White Gems", "White nails with small stones.", "white-gems", "Bridal"],
      ].map(([title, caption, image, tag], sortOrder) => ({ title, caption, image: img(image), tag, sortOrder })),
    );
  }

  if (await isEmpty(schema.review)) {
    // Placeholders for the layout only. The site labels them, and they are not sent to search engines.
    await db.insert(schema.review).values(
      [
        "Sample text. A real client review about their set and how long it lasted will go here.",
        "Sample text. Use this space for a review about a booking at the studio, in the client's own words.",
        "Sample text. A review about a press-on set ordered online will go here.",
      ].map((body, i) => ({ name: `Sample client ${i + 1}`, rating: 5, body, status: "approved" as const, isSample: true })),
    );
  }
  console.log("Seed finished");
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
