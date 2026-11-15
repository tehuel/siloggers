import { commonEs, createTranslator } from "@siloggers/core/i18n";

export const es = {
  ...commonEs,
  appName: "Sicarlog",
  appTagline: "Registro simple de vehículos",
  authenticatedHeading: (user: string) => `Sesión iniciada como ${user}`,
  authenticatedBody:
    "La shell PWA offline-first está conectada y lista para sincronizar.",
} as const;

export const t = createTranslator(es);
