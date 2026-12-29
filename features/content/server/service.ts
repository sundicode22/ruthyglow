import { eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { cleanContent, ContentError, contentKeys, contentRegistry, withDefaults, type Content, type ContentKey, type ContentMap } from "@/features/content/registry";
import { AppError, notFound } from "@/server/lib/errors";

const { content } = schema;

export const ContentService = {
  async section<K extends ContentKey>(key: K): Promise<Content<K>> {
    const row = await db.query.content.findFirst({ where: eq(content.key, key) });
    return withDefaults(key, row?.value);
  },
  async sections(): Promise<ContentMap> {
    const saved = new Map((await db.query.content.findMany()).map((r) => [r.key, r.value]));
    return Object.fromEntries(contentKeys.map((key) => [key, withDefaults(key, saved.get(key))])) as ContentMap;
  },
  async saveSection(key: string, input: unknown) {
    if (!Object.hasOwn(contentRegistry, key)) throw notFound("Section");
    try {
      const value = cleanContent(contentRegistry[key as ContentKey].fields, input);
      await db.insert(content).values({ key, value }).onConflictDoUpdate({ target: content.key, set: { value, updatedAt: new Date() } });
      return value;
    } catch (error) {
      if (error instanceof ContentError) throw new AppError(error.message);
      throw error;
    }
  },
  /** Go back to the original text. */
  async resetSection(key: string) {
    await db.delete(content).where(eq(content.key, key));
    return { key };
  },
};
