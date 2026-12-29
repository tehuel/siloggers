import { commonEn } from "@siloggers/core/i18n";

export const en = {
  ...commonEn,
  appName: "Sicarlog",
  vehicleFallback: "Vehicle",
  switchVehicle: "Switch vehicle",
  manageVehicles: "Manage vehicles",
  addVehicleAction: "New vehicle",
  vehiclesHeading: "Vehicles",
  newVehicleTitle: "New vehicle",
  editVehicleTitle: "Edit vehicle",
  vehicleNameLabel: "Name",
  vehicleNamePlaceholder: "e.g., My Car",
  consumptionUnitLabel: "Units / Consumption",
  saveAction: "Save",
  activeBadge: "Active",
  vehiclesCount: (count: number) =>
    count === 1 ? "1 vehicle" : `${count} vehicles`,
  confirmDeleteVehicle: (name: string) =>
    `Delete "${name}" and all its records?`,
  vehicleSavedToast: "Vehicle saved",
  vehicleDeletedToast: "Vehicle deleted",
  noVehiclesTitle: "No vehicles yet",
  noVehiclesBody:
    "Create your first vehicle to start logging fuel refills and expenses.",
  fuelHeading: "Fuel",
  addFuelAction: "Add refill",
  newFuelTitle: "New refill",
  editFuelTitle: "Edit refill",
  dateLabel: "Date",
  dateTimeLabel: "Date & time",
  odometerLabel: "Odometer",
  volumeLabel: "Volume",
  unitPriceLabel: "Unit price",
  totalCostLabel: "Total cost",
  fuelTypeLabel: "Fuel type",
  fuelTypeNone: "Unspecified",
  fuelTypeRegular: "Regular",
  fuelTypePremium: "Premium",
  detailsToggle: "Details",
  stationLabel: "Station",
  stationPlaceholder: "e.g., Shell, BP...",
  locationLabel: "Location",
  latitudeLabel: "Latitude",
  longitudeLabel: "Longitude",
  useCurrentLocation: "Use current location",
  locatingLabel: "Locating...",
  locationError: "Could not get location",
  clearLocation: "Clear",
  openLocationInMap: "View location on map",
  notesLabel: "Notes",
  notesOptionalPlaceholder: "Additional notes...",
  fullTankLabel: "Full tank",
  missedRefillLabel: "Missed previous refill",
  missedRefillBadge: "missed prior refill",
  noFuelLogs: "No refills logged yet.",
  fuelCol: "Refill",
  distanceCol: "Distance",
  consumptionCol: "Consumption",
  totalCol: "Total",
  actionsLabel: "Actions",
  localBadge: "local",
  fuelLogsCount: (count: number) =>
    count === 1 ? "1 refill" : `${count} refills`,
  confirmDeleteRefill: "Delete this fuel refill?",
  refillSavedToast: "Refill saved",
  refillDeletedToast: "Refill deleted",
  expensesHeading: "Expenses",
  addExpenseAction: "Log expense",
  newExpenseTitle: "New expense",
  editExpenseTitle: "Edit expense",
  categoryLabel: "Category",
  categoryMaintenance: "Maintenance",
  categoryRepair: "Repair",
  categoryInsurance: "Insurance",
  categoryTax: "Taxes",
  categoryTolls: "Tolls",
  categoryParking: "Parking",
  categoryOther: "Other",
  amountLabel: "Amount",
  odometerOptionalLabel: "Odometer (opt.)",
  descriptionCol: "Description",
  descriptionPlaceholder: "e.g., Oil change",
  noExpenses: "No expenses logged yet.",
  expensesCount: (count: number) =>
    count === 1 ? "1 expense" : `${count} expenses`,
  confirmDeleteExpense: "Delete this expense?",
  expenseSavedToast: "Expense saved",
  expenseDeletedToast: "Expense deleted",
  remindersHeading: "Reminders",
  addReminderAction: "New reminder",
  newReminderTitle: "New reminder",
  editReminderTitle: "Edit reminder",
  reminderTitleLabel: "Title",
  reminderTitlePlaceholder: "e.g., Oil change, Annual inspection",
  dueDateLabel: "Due date",
  dueOdometerLabel: "Due odometer",
  repeatEveryMonthsLabel: "Repeat every (months)",
  repeatEveryDistanceLabel: (unit: string) => `Repeat every (${unit})`,
  currentOdometerHint: (value: string, unit: string) =>
    `Current: ${value} ${unit}`,
  reminderTargetRequired:
    "Set at least a due date, due odometer, or repeat interval.",
  reminderStatusOverdue: "Overdue",
  reminderStatusSoon: "Due soon",
  reminderStatusCompleted: "Completed",
  reminderCompletedHeading: "Completed",
  completeReminderAction: "Mark complete",
  noReminders: "No reminders set yet.",
  remindersCount: (count: number) =>
    count === 1 ? "1 reminder" : `${count} reminders`,
  confirmDeleteReminder: "Delete this reminder?",
  reminderSavedToast: "Reminder saved",
  reminderCompletedToast: "Reminder completed",
  reminderRescheduledToast: "Reminder rescheduled",
  reminderDeletedToast: "Reminder deleted",
  reminderDueToday: "Due today",
  reminderOverdueDays: (days: number) =>
    days === 1 ? "1 day overdue" : `${days} days overdue`,
  reminderInDays: (days: number) =>
    days === 1 ? "in 1 day" : `in ${days} days`,
  reminderInMonths: (months: number) =>
    months === 1 ? "in 1 month" : `in ${months} months`,
  reminderDueNow: "Due now",
  reminderOverdueDistance: (value: string, unit: string) =>
    `${value} ${unit} overdue`,
  reminderInDistance: (value: string, unit: string) =>
    `in ${value} ${unit}`,
  reminderAtDistance: (value: string, unit: string) =>
    `at ${value} ${unit}`,
  reminderEveryMonths: (months: number) =>
    months === 1 ? "Every month" : `Every ${months} months`,
  reminderEveryDistance: (value: string, unit: string) =>
    `Every ${value} ${unit}`,
  reminderEveryBoth: (value: string, unit: string, months: number) =>
    months === 1
      ? `Every ${value} ${unit} or 1 month`
      : `Every ${value} ${unit} or ${months} months`,
  avgConsumptionLabel: (unit: string) => `Avg. (${unit})`,
  distanceTrackedLabel: "Distance tracked",
  totalFuelCostLabel: "Fuel cost",
  totalVolumeLabel: "Total volume",
  totalExpensesLabel: "Total expenses",
  loggedExpensesLabel: "Logged expenses",
  webhookDefaultsHeading: "Default values (optional)",
  webhookCreatedToast: "Webhook created",
  webhookDeletedToast: "Webhook deleted",
  vehicleNotFound: "Vehicle not found",
  backToVehicles: "← Back to vehicles",
  vehicleMembersDescription:
    "Other users who can view and edit this vehicle.",
  webhookTargetLabel: "Type",
  webhooksDescription:
    "Log fuel refills or expenses from other services or shortcuts.",
  importDataTitle: "Import data",
  importVehicleLabel: "Vehicle",
  importTypeLabel: "Data type",
  importTypeRefills: "Fuel refills",
  importTypeExpenses: "Expenses",
  importNoVehiclesTitle: "No vehicles yet",
  importNoVehiclesBody:
    "Create your first vehicle to import fuel refills or expenses.",
  importCsvHintRefills:
    "Expected columns: `date`, `odometer` and at least 2 of (`volume`, `unit_price`, `total_cost`). Optional: `full_tank`, `missed`, `fuel_type` (`regular`|`premium`), `station`, `latitude`, `longitude`, `notes`",
  importCsvHintExpenses:
    "Expected columns: `date`, `category` (`maintenance`|`repair`|`insurance`|`tax`|`tolls`|`parking`|`other`), `amount`, `description`. Optional: `odometer`",
  importMissingColumns: (cols: readonly string[]) =>
    cols.length === 1
      ? `Missing required column: \`${cols[0]}\`.`
      : `Missing required columns: ${cols.map((c) => `\`${c}\``).join(", ")}.`,
  importMissingPricingColumns:
    "Must include at least 2 of the columns: `volume`, `unit_price`, `total_cost`.",
  importSummaryRefillsReady: (count: number) =>
    count === 1 ? "1 refill ready" : `${count} refills ready`,
  importSummaryExpensesReady: (count: number) =>
    count === 1 ? "1 expense ready" : `${count} expenses ready`,
  importRefillsResultToast: (imported: number, duplicates: number) => {
    const base =
      imported === 1 ? "1 refill imported" : `${imported} refills imported`;
    if (duplicates === 0) return base;
    const dupLabel =
      duplicates === 1 ? "1 duplicate skipped" : `${duplicates} duplicates skipped`;
    return `${base} (${dupLabel})`;
  },
  importExpensesResultToast: (imported: number, duplicates: number) => {
    const base =
      imported === 1 ? "1 expense imported" : `${imported} expenses imported`;
    if (duplicates === 0) return base;
    const dupLabel =
      duplicates === 1 ? "1 duplicate skipped" : `${duplicates} duplicates skipped`;
    return `${base} (${dupLabel})`;
  },
} as const;
