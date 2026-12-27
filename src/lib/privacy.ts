import { sql } from "drizzle-orm";
import { themes, users } from "@/db/schema";

/**
 * How people are named in public views. Used in queries, so a hidden name never leaves the database.
 *
 *  - publicName: the name, or "Anonymous" when the person chose to show expertise only.
 *  - credited*: for ideas, themes and proposals. A name (and a link to the profile) appears only when
 *    the person is not anonymous AND asked for credit; otherwise the idea is shown as the community's.
 */
export const ANONYMOUS = "Anonymous";
export const UNCREDITED = "the community";

export const publicName = sql<string>`case when ${users.showName} then ${users.name} else ${ANONYMOUS} end`;
export const creditedName = sql<string>`case when ${users.showName} and ${users.creditIdeas} then ${users.name} else ${UNCREDITED} end`;
export const creditedHandle = sql<string | null>`case when ${users.showName} and ${users.creditIdeas} then ${users.handle} else null end`;
/** Handles are generated, never derived from a hidden name (see handleFor in the account actions). */

/** Themes carry their own choice: a name appears only when the person shows their name AND ticked "put my name with this idea". */
export const themeCreditedName = sql<string>`case when ${users.showName} and ${themes.creditName} then ${users.name} else ${UNCREDITED} end`;
export const themeCreditedHandle = sql<string | null>`case when ${users.showName} and ${themes.creditName} then ${users.handle} else null end`;
