import type { Idea } from "../types";
import { birthday, business, chag, community, daily, mazaltov, refua, shabbat, todah } from "./greetings";
import { simcha } from "./simcha";

/** עשר הברכות, בסדר שבו הן מוצגות בבחירה */
export const IDEAS: Idea[] = [simcha, birthday, mazaltov, shabbat, chag, daily, refua, todah, business, community];

export const ideaById = (id: string | null | undefined) => IDEAS.find((i) => i.id === id) ?? IDEAS[0];
