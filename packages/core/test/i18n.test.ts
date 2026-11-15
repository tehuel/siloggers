import { describe, expect, test } from "bun:test";
import { commonEs, commonT, createTranslator } from "../src/i18n.ts";

describe("@siloggers/core i18n", () => {
  test("translates static strings and parameterized formatters", () => {
    const t = createTranslator({
      ...commonEs,
      appTitle: "Sicarlog",
      entryCount: (n: number) => `${n} ${n === 1 ? "entrada" : "entradas"}`,
    });

    expect(t("appTitle")).toBe("Sicarlog");
    expect(t("entryCount", 1)).toBe("1 entrada");
    expect(t("entryCount", 3)).toBe("3 entradas");
    expect(t("offline", 2)).toBe("Sin conexión (2)");
    expect(commonT("synced")).toBe("✓ Sincronizado");
  });
});
