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

/**
 * Shared Spanish strings for auth, sync, modals, theme, and footer across Siloggers apps.
 */
export const commonEs = {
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
} as const;

export const commonT = createTranslator(commonEs);
