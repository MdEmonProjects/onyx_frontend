import "server-only";
import { revalidateTag } from "next/cache";
import { TAGS } from "@/lib/store";

/**
 * Drops the store's cached copy of what an admin just changed, so the next
 * visit to the shop reads the database again. `expire: 0` means nobody is
 * served the old version, which is what an admin checking their edit expects.
 */
export function expire(...tags: (keyof typeof TAGS)[]) {
  for (const tag of tags) revalidateTag(TAGS[tag], { expire: 0 });
}
