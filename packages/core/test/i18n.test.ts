import { afterEach, describe, expect, test } from "bun:test";
import {
  DEFAULT_LOCALE,
  commonEn,
  commonEs,
  commonT,
  createTranslator,
  getFormattingLocale,
  getLocale,
  setLocale,
  subscribeLocale,
} from "../src/i18n.ts";

describe("@siloggers/core i18n", () => {
  afterEach(() => {
    setLocale(DEFAULT_LOCALE);
  });

  test("defaults to English and translates static strings and formatters", () => {
    expect(getLocale()).toBe("en");
    expect(commonT("synced")).toBe("Synced");
    expect(commonT("offline", 2)).toBe("Offline (2)");

    const t = createTranslator({
      en: {
        ...commonEn,
        appTitle: "Sicarlog",
        entryCount: (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`,
      },
      es: {
        ...commonEs,
        appTitle: "Sicarlog",
        entryCount: (n: number) => `${n} ${n === 1 ? "entrada" : "entradas"}`,
      },
    });

    expect(t("appTitle")).toBe("Sicarlog");
    expect(t("entryCount", 1)).toBe("1 entry");
    expect(t("entryCount", 3)).toBe("3 entries");

    setLocale("es");
    expect(getLocale()).toBe("es");
    expect(t("entryCount", 1)).toBe("1 entrada");
    expect(t("entryCount", 3)).toBe("3 entradas");
    expect(t("offline", 2)).toBe("Sin conexión (2)");
    expect(commonT("synced")).toBe("Sincronizado");
  });

  test("notifies subscribers only when locale changes", () => {
    let calls = 0;
    const unsubscribe = subscribeLocale(() => {
      calls += 1;
    });

    setLocale("en");
    expect(calls).toBe(0);

    setLocale("es");
    expect(calls).toBe(1);

    setLocale("es");
    expect(calls).toBe(1);

    unsubscribe();
    setLocale("en");
    expect(calls).toBe(1);
  });

  test("resolves formatting locale preserving matching browser region", () => {
    expect(getFormattingLocale("es", "es-AR")).toBe("es-AR");
    expect(getFormattingLocale("en", "en-GB")).toBe("en-GB");
    expect(getFormattingLocale("en", "es-AR")).toBe("en");
    expect(getFormattingLocale("es", "en-US")).toBe("es");
    expect(getFormattingLocale("en", undefined)).toBe("en");
  });
});
