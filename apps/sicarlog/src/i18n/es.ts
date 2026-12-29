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
