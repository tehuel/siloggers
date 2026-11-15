import { commonEs, createTranslator } from "@siloggers/core/i18n";

export const es = {
  ...commonEs,
  appName: "Sicarlog",
  vehicleFallback: "Vehículo",
  manageVehicles: "Administrar vehículos",
  addVehicleAction: "Nuevo vehículo",
  vehiclesHeading: "Vehículos",
  newVehicleTitle: "Nuevo vehículo",
  editVehicleTitle: "Editar vehículo",
  vehicleNameLabel: "Nombre del vehículo",
  vehicleNamePlaceholder: "Ej: Mi Auto",
  makePlaceholder: "Marca (opc.)",
  modelPlaceholder: "Modelo (opc.)",
  yearPlaceholder: "Año",
  distanceUnitLabel: "Distancia",
  volumeUnitLabel: "Volumen",
  volumeUnitLiters: "Litros (L)",
  volumeUnitGallons: "Galones (gal)",
  currencyLabel: "Moneda",
  saveVehicle: "Guardar vehículo",
  activeBadge: "Activo",
  editAction: "Editar",
  vehiclesCount: (count: number) =>
    count === 1 ? "1 vehículo" : `${count} vehículos`,
  confirmDeleteVehicle: (name: string) =>
    `¿Eliminar "${name}" y todos sus registros?`,
  vehicleSavedToast: "Vehículo guardado",
  vehicleDeletedToast: "Vehículo eliminado",
} as const;

export const t = createTranslator(es);
