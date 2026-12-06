import { createTranslator } from "@siloggers/core/i18n";
import { en } from "./en.ts";
import { es } from "./es.ts";

export const t = createTranslator({ en, es });
export { en, es };
