import type { Locale as DateFnsLocale } from "date-fns";
import { enUS, es } from "date-fns/locale";

export const SUPPORTED_LOCALES = ["en", "es"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  es: "Español",
};

const LOCALE_STORAGE_KEY = "locale";

export type TranslationValue = string | ((...args: never[]) => string);
export type TranslationDict = Record<string, TranslationValue>;
export type TranslationSchema<T extends TranslationDict> = {
  [K in keyof T]: T[K] extends (...a: infer P) => string
    ? (...a: P) => string
    : string;
};
export type MultiLocaleDicts<T extends TranslationDict> = {
  en: T;
  es: TranslationSchema<T>;
};
export type Translator<T extends TranslationDict> = <K extends keyof T>(
  key: K,
  ...args: T[K] extends (...a: infer P) => string ? P : []
) => string;

const listeners = new Set<() => void>();

function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "es";
}

function readStoredLocale(): Locale {
  if (typeof localStorage === "undefined") return DEFAULT_LOCALE;
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(saved) ? saved : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

let currentLocale: Locale = readStoredLocale();

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  if (!isLocale(next)) return;
  if (typeof localStorage !== "undefined") {
    try {
      if (next === DEFAULT_LOCALE) {
        localStorage.removeItem(LOCALE_STORAGE_KEY);
      } else {
        localStorage.setItem(LOCALE_STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage errors (e.g. private browsing / restricted storage)
    }
  }
  if (next === currentLocale) return;
  currentLocale = next;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDateLocale(locale: Locale = currentLocale): DateFnsLocale {
  return locale === "es" ? es : enUS;
}

/**
 * Resolves a BCP 47 locale tag for `Intl` / `toLocale*` formatting without
 * requiring extra user configuration: preserves the browser's regional tag
 * (e.g. `es-AR`, `en-GB`) when its primary language matches the active app
 * locale, and falls back to the active locale otherwise.
 */
export function getFormattingLocale(
  locale: Locale = currentLocale,
  browserLocale: string | undefined = typeof navigator !== "undefined"
    ? navigator.language
    : undefined
): string {
  if (browserLocale) {
    const primary = browserLocale.split("-")[0]?.toLowerCase();
    if (primary === locale) return browserLocale;
  }
  return locale;
}

function isMultiLocaleDicts<T extends TranslationDict>(
  input: T | MultiLocaleDicts<T>
): input is MultiLocaleDicts<T> {
  const candidate = input as Record<string, unknown>;
  return (
    typeof candidate.en === "object" &&
    candidate.en !== null &&
    typeof candidate.es === "object" &&
    candidate.es !== null
  );
}

/**
 * Creates a type-safe translation helper from a single dictionary or a
 * per-locale dictionary map (`{ en, es }`) that resolves against the active locale.
 */
export function createTranslator<T extends TranslationDict>(
  dicts: MultiLocaleDicts<T>
): Translator<T>;
export function createTranslator<T extends TranslationDict>(
  dict: T
): Translator<T>;
export function createTranslator<T extends TranslationDict>(
  dictOrDicts: T | MultiLocaleDicts<T>
): Translator<T> {
  return function t<K extends keyof T>(
    key: K,
    ...args: T[K] extends (...a: infer P) => string ? P : []
  ): string {
    const dict = isMultiLocaleDicts(dictOrDicts)
      ? dictOrDicts[currentLocale]
      : dictOrDicts;
    const entry = dict[key];
    if (typeof entry === "function") {
      return (entry as (...a: unknown[]) => string)(...args);
    }
    return entry as string;
  };
}

/**
 * Shared English strings (default) for auth, sync, modals, theme, language, and UI across Siloggers apps.
 */
export const commonEn = {
  authRequiredTitle: "Sign in required",
  authRequiredBody:
    "Sign in through the central portal to access and sync your data.",
  retryAuth: "Retry",
  syncing: "Syncing…",
  syncNow: "Sync now",
  offline: (count: number) => `Offline (${count})`,
  unsynced: (count: number) => `${count} unsynced`,
  synced: "Synced",
  logout: "Sign out",
  settings: "Settings",
  appearanceSection: "Appearance",
  themeLabel: "Theme",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
  languageLabel: "Language",
  dataSection: "Data",
  accountSection: "Account",
  cancel: "Cancel",
  close: "Close",
  editAction: "Edit",
  deleteAction: "Delete",
  confirmTitle: "Confirm",
  exportJson: "Export JSON",
  importCsv: "Import",
  importFileLabel: "CSV file",
  importDownloadSample: "Download sample",
  importSubmit: "Import",
  importNoValidRows: "No valid rows found to import.",
  importSummarySkipped: (count: number) =>
    count === 1 ? "1 invalid row skipped" : `${count} invalid rows skipped`,
  switchToLight: "Light theme",
  switchToDark: "Dark theme",
  webhook: "Webhook",
  webhooks: "Webhooks",
  newWebhook: "New webhook",
  copyLink: "Copy link",
  urlLabel: "URL",
  linkCopied: "Link copied",
  pendingSync: "Pending sync",
  createWebhook: "Create webhook",
  deleteWebhook: "Delete webhook",
  confirmDeleteWebhook: (label: string) => `Delete webhook "${label}"?`,
  noWebhooks: "No webhooks yet.",
  webhookLabel: "Name",
  webhookLabelPlaceholder: "e.g., Physical button",
  prevPage: "← Prev",
  nextPage: "Next →",
  pageOf: (current: number, total: number) => `Page ${current} of ${total}`,
  colorLabel: "Color",
  colorNone: "No color",
  colorRed: "Red",
  colorOrange: "Orange",
  colorYellow: "Yellow",
  colorGreen: "Green",
  colorCyan: "Cyan",
  colorBlue: "Blue",
  colorPurple: "Purple",
  colorPink: "Pink",
  integrations: "Integrations",
  sharedWith: "Shared with",
  memberPlaceholder: "Username",
  addMember: "Add",
  noMembers: "Not shared with other users.",
  ownerLabel: "Owner",
  removeMember: "Remove user",
  confirmRemoveMember: (username: string) => `Remove "${username}"?`,
  memberAddedToast: "User added",
  memberRemovedToast: "User removed",
  memberAlreadyAdded: "This user already has access.",
  sharedBadge: "Shared",
  timeFrameLabel: "Time frame",
  timeFrame7d: "7d",
  timeFrame30d: "30d",
  timeFrame12m: "12m",
  timeFrameAll: "All",
  noItemsInTimeFrame: "No records in this period.",
  summaryTotalLabel: "Total",
  summaryAverageLabel: "Average",
} as const;

/**
 * Shared Spanish strings for auth, sync, modals, theme, language, and UI across Siloggers apps.
 */
export const commonEs: TranslationSchema<typeof commonEn> = {
  authRequiredTitle: "Sesión requerida",
  authRequiredBody:
    "Iniciá sesión a través del portal central para acceder y sincronizar tus datos.",
  retryAuth: "Reintentar",
  syncing: "Sincronizando…",
  syncNow: "Sincronizar ahora",
  offline: (count: number) => `Sin conexión (${count})`,
  unsynced: (count: number) => `${count} sin sincronizar`,
  synced: "Sincronizado",
  logout: "Cerrar sesión",
  settings: "Ajustes",
  appearanceSection: "Apariencia",
  themeLabel: "Tema",
  themeSystem: "Sistema",
  themeLight: "Claro",
  themeDark: "Oscuro",
  languageLabel: "Idioma",
  dataSection: "Datos",
  accountSection: "Cuenta",
  cancel: "Cancelar",
  close: "Cerrar",
  editAction: "Editar",
  deleteAction: "Eliminar",
  confirmTitle: "Confirmar",
  exportJson: "Exportar JSON",
  importCsv: "Importar",
  importFileLabel: "Archivo CSV",
  importDownloadSample: "Descargar ejemplo",
  importSubmit: "Importar",
  importNoValidRows: "No se encontraron filas válidas para importar.",
  importSummarySkipped: (count: number) =>
    count === 1 ? "1 fila inválida omitida" : `${count} filas inválidas omitidas`,
  switchToLight: "Tema claro",
  switchToDark: "Tema oscuro",
  webhook: "Webhook",
  webhooks: "Webhooks",
  newWebhook: "Nuevo webhook",
  copyLink: "Copiar enlace",
  urlLabel: "URL",
  linkCopied: "Enlace copiado",
  pendingSync: "Pendiente de sincronizar",
  createWebhook: "Crear webhook",
  deleteWebhook: "Eliminar webhook",
  confirmDeleteWebhook: (label: string) => `¿Eliminar el webhook "${label}"?`,
  noWebhooks: "No hay webhooks.",
  webhookLabel: "Nombre",
  webhookLabelPlaceholder: "Ej: Botón físico",
  prevPage: "← Ant",
  nextPage: "Sig →",
  pageOf: (current: number, total: number) => `Página ${current} de ${total}`,
  colorLabel: "Color",
  colorNone: "Sin color",
  colorRed: "Rojo",
  colorOrange: "Naranja",
  colorYellow: "Amarillo",
  colorGreen: "Verde",
  colorCyan: "Cian",
  colorBlue: "Azul",
  colorPurple: "Violeta",
  colorPink: "Rosa",
  integrations: "Integraciones",
  sharedWith: "Compartido con",
  memberPlaceholder: "Nombre de usuario",
  addMember: "Agregar",
  noMembers: "No está compartido con otros usuarios.",
  ownerLabel: "Creador",
  removeMember: "Quitar usuario",
  confirmRemoveMember: (username: string) => `¿Quitar a "${username}"?`,
  memberAddedToast: "Usuario agregado",
  memberRemovedToast: "Usuario quitado",
  memberAlreadyAdded: "Este usuario ya tiene acceso.",
  sharedBadge: "Compartido",
  timeFrameLabel: "Período",
  timeFrame7d: "7d",
  timeFrame30d: "30d",
  timeFrame12m: "12m",
  timeFrameAll: "Todo",
  noItemsInTimeFrame: "No hay registros en este período.",
  summaryTotalLabel: "Total",
  summaryAverageLabel: "Promedio",
};

export const commonT = createTranslator({ en: commonEn, es: commonEs });
