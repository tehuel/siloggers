export type TranslationValue = string | ((...args: never[]) => string);
export type TranslationDict = Record<string, TranslationValue>;

/**
 * Creates a type-safe translation helper from a dictionary object.
 * Keys map directly to string literals or formatter functions.
 */
export function createTranslator<T extends TranslationDict>(dict: T) {
  return function t<K extends keyof T>(
    key: K,
    ...args: T[K] extends (...a: infer P) => string ? P : []
  ): string {
    const entry = dict[key];
    if (typeof entry === "function") {
      return (entry as (...a: unknown[]) => string)(...args);
    }
    return entry as string;
  };
}
