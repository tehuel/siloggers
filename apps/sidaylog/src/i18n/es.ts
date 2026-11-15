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
  dashboardHeading: "Tus tracks",
  newTrack: "Nuevo track",
  createTrackTitle: "Nuevo track",
  createTrackSubmit: "Crear track",
  cancel: "Cancelar",
  close: "Cerrar",
  trackNameLabel: "Nombre",
  trackNamePlaceholder: "Ej: Ejercicio, Agua, Diario...",
  trackTypeLabel: "Tipo",
  trackTypeHabit: "Hábito",
  trackTypeNumeric: "Numérico",
  trackTypeText: "Texto",
  trackColorLabel: "Color",
  trackColorNone: "Sin color",
  trackDescriptionLabel: "Descripción",
  trackDescriptionPlaceholder: "Opcional...",
  noTracksTitle: "Todavía no tenés tracks",
  noTracksBody: "Creá tu primer track para empezar a registrar hábitos, métricas o notas.",
} as const;

export const t = createTranslator(es);
