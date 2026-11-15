import { createTranslator } from "@siloggers/core/i18n";

export const es = {
  appName: "Sidaylog",
  appTagline: "Registro simple de hábitos y notas diarias",
  authRequiredTitle: "Sesión requerida",
  authRequiredBody:
    "Iniciá sesión a través del portal central para acceder y sincronizar tus datos.",
  retryAuth: "Reintentar",
  authenticatedHeading: (user: string) => `Sesión iniciada como ${user}`,
  authenticatedBody:
    "La shell PWA offline-first está conectada y lista para sincronizar.",
  syncing: "Sincronizando…",
  syncNow: "Sincronizar ahora",
  offline: (count: number) => `Sin conexión (${count})`,
  unsynced: (count: number) => `${count} sin sincronizar`,
  synced: "✓ Sincronizado",
  logout: "Salir",
} as const;

export const t = createTranslator(es);
