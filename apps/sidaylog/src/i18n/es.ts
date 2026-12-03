import { commonEs, createTranslator } from "@siloggers/core/i18n";

export const es = {
  ...commonEs,
  appName: "Sidaylog",
  newTrack: "Nuevo track",
  createTrackTitle: "Nuevo track",
  createTrackSubmit: "Crear track",
  trackNameLabel: "Nombre",
  trackNamePlaceholder: "Ej: Ejercicio, Agua, Diario...",
  trackTypeLabel: "Tipo",
  trackTypeHabit: "Hábito",
  trackTypeNumeric: "Numérico",
  trackTypeText: "Texto",
  trackDescriptionLabel: "Descripción",
  trackDescriptionPlaceholder: "Opcional...",
  noTracksTitle: "Todavía no tenés tracks",
  noTracksBody: "Creá tu primer track para empezar a registrar hábitos, métricas o notas.",
  completeAction: "Completar",
  logAction: "Registrar",
  valueLabel: "Valor",
  valuePlaceholder: "Valor...",
  noteLabel: "Nota",
  notePlaceholder: "Añadir nota...",
  entryLoggedToast: (trackName: string) => `Entrada registrada en ${trackName}`,
  backToDashboard: "← Volver",
  entriesHeading: "Historial de entradas",
  entriesCount: (count: number) => (count === 1 ? "1 entrada" : `${count} entradas`),
  noEntriesTitle: "Sin entradas",
  trackNotFound: "Track no encontrado",
  logEntryTitle: "Registrar entrada",
  logEntrySubmit: "Registrar entrada",
  timestampLabel: "Fecha y hora",
  noteOptionalPlaceholder: "Nota...",
  editTrack: "Editar",
  editTrackTitle: "Editar track",
  saveChanges: "Guardar cambios",
  trackUpdatedToast: "Track actualizado",
  confirmDeleteEntry: "¿Eliminar entrada?",
  confirmDeleteTrack: (name: string) =>
    `¿Eliminar "${name}" y todas sus entradas?`,
  deleteEntryLabel: "Eliminar entrada",
  entryDeletedToast: "Entrada eliminada",
  trackDeletedToast: "Track eliminado",
  searchPlaceholder: "Buscar tracks...",
  clearSearch: "Limpiar búsqueda",
  noSearchMatchesTitle: "Sin resultados",
  noSearchMatchesBody: (query: string) =>
    `No hay tracks que coincidan con "${query}".`,
  reorderTrack: "Reordenar track",
  webhookDefaultValueLabel: "Valor por defecto (opcional)",
  webhookDefaultNoteLabel: "Nota por defecto (opcional)",
  webhookCreatedToast: "Webhook creado",
  webhookDeletedToast: "Webhook eliminado",
  chartRange7d: "7d",
  chartRange30d: "30d",
  chartRange12m: "12m",
  chartModeGrid: "Cuadrícula",
  chartModeBars: "Barras",
  chartModeLine: "Línea",
  chartDashboardLabel: "Gráfico en inicio (7d)",
  chartRangeLabel: "Período",
  chartModeLabel: "Tipo de gráfico",
  chartOptionsLabel: "Opciones del gráfico",
  importCsv: "Importar",
  importEntriesTitle: "Importar entradas",
  importTrackLabel: "Track",
  importFileLabel: "Archivo CSV",
  importCsvHintHabit: "Columnas esperadas: timestamp, note (opcional)",
  importCsvHintNumeric: "Columnas esperadas: timestamp, value, note (opcional)",
  importCsvHintText: "Columnas esperadas: timestamp, note",
  importMissingTimestamp: 'El archivo debe incluir una columna "timestamp".',
  importNoValidRows: "No se encontraron filas válidas para este track.",
  importSummaryReady: (count: number) =>
    count === 1 ? "1 entrada lista" : `${count} entradas listas`,
  importSummarySkipped: (count: number) =>
    count === 1 ? "1 fila inválida omitida" : `${count} filas inválidas omitidas`,
  importSubmit: "Importar",
  importResultToast: (imported: number, duplicates: number) => {
    const base =
      imported === 1 ? "1 entrada importada" : `${imported} entradas importadas`;
    if (duplicates === 0) return base;
    const dupLabel =
      duplicates === 1 ? "1 duplicada omitida" : `${duplicates} duplicadas omitidas`;
    return `${base} (${dupLabel})`;
  },
} as const;

export const t = createTranslator(es);
