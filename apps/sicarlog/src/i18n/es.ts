import { commonEs, type TranslationSchema } from "@siloggers/core/i18n";
import type { en } from "./en.ts";

export const es: TranslationSchema<typeof en> = {
  ...commonEs,
  appName: "Sicarlog",
  vehicleFallback: "Vehículo",
  switchVehicle: "Cambiar vehículo",
  manageVehicles: "Administrar vehículos",
  addVehicleAction: "Nuevo vehículo",
  vehiclesHeading: "Vehículos",
  newVehicleTitle: "Nuevo vehículo",
  editVehicleTitle: "Editar vehículo",
  vehicleNameLabel: "Nombre",
  vehicleNamePlaceholder: "Ej: Mi Auto",
  consumptionUnitLabel: "Unidades / Consumo",
  saveAction: "Guardar",
  activeBadge: "Activo",
  vehiclesCount: (count: number) =>
    count === 1 ? "1 vehículo" : `${count} vehículos`,
  confirmDeleteVehicle: (name: string) =>
    `¿Eliminar "${name}" y todos sus registros?`,
  vehicleSavedToast: "Vehículo guardado",
  vehicleDeletedToast: "Vehículo eliminado",
  noVehiclesTitle: "Todavía no tenés vehículos",
  noVehiclesBody:
    "Creá tu primer vehículo para empezar a registrar cargas de combustible y gastos.",
  fuelHeading: "Combustible",
  addFuelAction: "Cargar combustible",
  newFuelTitle: "Nueva carga",
  editFuelTitle: "Editar carga",
  dateLabel: "Fecha",
  dateTimeLabel: "Fecha y hora",
  odometerLabel: "Odómetro",
  volumeLabel: "Volumen",
  unitPriceLabel: "Precio unitario",
  totalCostLabel: "Costo total",
  fuelTypeLabel: "Combustible",
  fuelTypeNone: "Sin especificar",
  fuelTypeRegular: "Regular / Súper",
  fuelTypePremium: "Premium",
  detailsToggle: "Detalles",
  stationLabel: "Estación",
  stationPlaceholder: "Ej: YPF, Shell...",
  locationLabel: "Ubicación",
  latitudeLabel: "Latitud",
  longitudeLabel: "Longitud",
  useCurrentLocation: "Usar ubicación actual",
  locatingLabel: "Obteniendo...",
  locationError: "No se pudo obtener la ubicación",
  clearLocation: "Quitar",
  openLocationInMap: "Ver ubicación en el mapa",
  notesLabel: "Notas",
  notesOptionalPlaceholder: "Notas adicionales...",
  fullTankLabel: "Tanque lleno",
  missedRefillLabel: "Carga anterior perdida",
  missedRefillBadge: "carga previa perdida",
  noFuelLogs: "Todavía no hay cargas registradas.",
  fuelCol: "Carga",
  distanceCol: "Distancia",
  consumptionCol: "Consumo",
  totalCol: "Total",
  actionsLabel: "Acciones",
  localBadge: "local",
  fuelLogsCount: (count: number) =>
    count === 1 ? "1 carga" : `${count} cargas`,
  confirmDeleteRefill: "¿Eliminar esta carga de combustible?",
  refillSavedToast: "Carga guardada",
  refillDeletedToast: "Carga eliminada",
  expensesHeading: "Gastos",
  addExpenseAction: "Registrar gasto",
  newExpenseTitle: "Nuevo gasto",
  editExpenseTitle: "Editar gasto",
  categoryLabel: "Categoría",
  categoryMaintenance: "Mantenimiento",
  categoryRepair: "Reparación",
  categoryInsurance: "Seguro",
  categoryTax: "Impuestos",
  categoryTolls: "Peajes",
  categoryParking: "Estacionamiento",
  categoryOther: "Otro",
  amountLabel: "Monto",
  odometerOptionalLabel: "Odómetro (opc.)",
  descriptionCol: "Descripción",
  descriptionPlaceholder: "Ej: Cambio de aceite",
  noExpenses: "Todavía no hay gastos registrados.",
  expensesCount: (count: number) =>
    count === 1 ? "1 gasto" : `${count} gastos`,
  confirmDeleteExpense: "¿Eliminar este gasto?",
  expenseSavedToast: "Gasto guardado",
  expenseDeletedToast: "Gasto eliminado",
  remindersHeading: "Recordatorios",
  addReminderAction: "Nuevo recordatorio",
  newReminderTitle: "Nuevo recordatorio",
  editReminderTitle: "Editar recordatorio",
  reminderTitleLabel: "Título",
  reminderTitlePlaceholder: "Ej: Service, VTV, Rotación de cubiertas",
  dueDateLabel: "Fecha objetivo",
  dueOdometerLabel: "Odómetro objetivo",
  repeatEveryMonthsLabel: "Repetir cada (meses)",
  repeatEveryDistanceLabel: (unit: string) => `Repetir cada (${unit})`,
  currentOdometerHint: (value: string, unit: string) =>
    `Actual: ${value} ${unit}`,
  reminderTargetRequired:
    "Definí al menos una fecha, un odómetro objetivo o un intervalo.",
  reminderStatusOverdue: "Vencido",
  reminderStatusSoon: "Próximo",
  reminderStatusCompleted: "Completado",
  reminderCompletedHeading: "Completados",
  completeReminderAction: "Marcar como completado",
  noReminders: "Todavía no hay recordatorios.",
  remindersCount: (count: number) =>
    count === 1 ? "1 recordatorio" : `${count} recordatorios`,
  confirmDeleteReminder: "¿Eliminar este recordatorio?",
  reminderSavedToast: "Recordatorio guardado",
  reminderCompletedToast: "Recordatorio completado",
  reminderRescheduledToast: "Recordatorio reprogramado",
  reminderDeletedToast: "Recordatorio eliminado",
  reminderDueToday: "Vence hoy",
  reminderOverdueDays: (days: number) =>
    days === 1 ? "Vencido hace 1 día" : `Vencido hace ${days} días`,
  reminderInDays: (days: number) =>
    days === 1 ? "en 1 día" : `en ${days} días`,
  reminderInMonths: (months: number) =>
    months === 1 ? "en 1 mes" : `en ${months} meses`,
  reminderDueNow: "Vence ahora",
  reminderOverdueDistance: (value: string, unit: string) =>
    `Pasado por ${value} ${unit}`,
  reminderInDistance: (value: string, unit: string) =>
    `en ${value} ${unit}`,
  reminderAtDistance: (value: string, unit: string) =>
    `a los ${value} ${unit}`,
  reminderEveryMonths: (months: number) =>
    months === 1 ? "Cada mes" : `Cada ${months} meses`,
  reminderEveryDistance: (value: string, unit: string) =>
    `Cada ${value} ${unit}`,
  reminderEveryBoth: (value: string, unit: string, months: number) =>
    months === 1
      ? `Cada ${value} ${unit} o 1 mes`
      : `Cada ${value} ${unit} o ${months} meses`,
  avgConsumptionLabel: (unit: string) => `Prom. (${unit})`,
  distanceTrackedLabel: "Distancia registrada",
  totalFuelCostLabel: "Gasto en combustible",
  totalVolumeLabel: "Volumen total",
  totalExpensesLabel: "Gastos totales",
  loggedExpensesLabel: "Gastos registrados",
  webhookDefaultsHeading: "Valores por defecto (opcional)",
  webhookCreatedToast: "Webhook creado",
  webhookDeletedToast: "Webhook eliminado",
  vehicleNotFound: "Vehículo no encontrado",
  backToVehicles: "← Volver a vehículos",
  vehicleMembersDescription:
    "Otros usuarios que pueden ver y editar este vehículo.",
  webhookTargetLabel: "Tipo",
  webhooksDescription:
    "Registrá cargas de combustible o gastos desde otros servicios o atajos.",
  importDataTitle: "Importar datos",
  importVehicleLabel: "Vehículo",
  importTypeLabel: "Tipo de datos",
  importTypeRefills: "Cargas de combustible",
  importTypeExpenses: "Gastos",
  importNoVehiclesTitle: "Todavía no tenés vehículos",
  importNoVehiclesBody:
    "Creá tu primer vehículo para poder importar cargas de combustible o gastos.",
  importCsvHintRefills:
    "Columnas esperadas: `date`, `odometer` y al menos 2 de (`volume`, `unit_price`, `total_cost`). Opcionales: `full_tank`, `missed`, `fuel_type` (`regular`|`premium`), `station`, `latitude`, `longitude`, `notes`",
  importCsvHintExpenses:
    "Columnas esperadas: `date`, `category` (`maintenance`|`repair`|`insurance`|`tax`|`tolls`|`parking`|`other`), `amount`, `description`. Opcional: `odometer`",
  importMissingColumns: (cols: readonly string[]) =>
    cols.length === 1
      ? `Falta la columna requerida: \`${cols[0]}\`.`
      : `Faltan columnas requeridas: ${cols.map((c) => `\`${c}\``).join(", ")}.`,
  importMissingPricingColumns:
    "Debe incluir al menos 2 de las columnas: `volume`, `unit_price`, `total_cost`.",
  importSummaryRefillsReady: (count: number) =>
    count === 1 ? "1 carga lista" : `${count} cargas listas`,
  importSummaryExpensesReady: (count: number) =>
    count === 1 ? "1 gasto listo" : `${count} gastos listos`,
  importRefillsResultToast: (imported: number, duplicates: number) => {
    const base =
      imported === 1 ? "1 carga importada" : `${imported} cargas importadas`;
    if (duplicates === 0) return base;
    const dupLabel =
      duplicates === 1 ? "1 duplicada omitida" : `${duplicates} duplicadas omitidas`;
    return `${base} (${dupLabel})`;
  },
  importExpensesResultToast: (imported: number, duplicates: number) => {
    const base =
      imported === 1 ? "1 gasto importado" : `${imported} gastos importados`;
    if (duplicates === 0) return base;
    const dupLabel =
      duplicates === 1 ? "1 duplicado omitido" : `${duplicates} duplicados omitidos`;
    return `${base} (${dupLabel})`;
  },
};
