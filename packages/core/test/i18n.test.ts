import { describe, expect, test } from "bun:test";
import { createTranslator } from "../src/i18n.ts";

describe("@siloggers/core i18n", () => {
  test("translates static strings and parameterized formatters", () => {
    const t = createTranslator({
      appTitle: "Sicarlog",
      entryCount: (n: number) => `${n} ${n === 1 ? "entrada" : "entradas"}`,
    });

    expect(t("appTitle")).toBe("Sicarlog");
    expect(t("entryCount", 1)).toBe("1 entrada");
    expect(t("entryCount", 3)).toBe("3 entradas");
  });
});
