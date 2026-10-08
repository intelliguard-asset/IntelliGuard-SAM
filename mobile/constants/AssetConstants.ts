export const STATUS_OPTIONS = ["Active", "Stolen"] as const;

export type AssetStatusOption = (typeof STATUS_OPTIONS)[number];

export const DEFAULT_ASSET_STATE = {
  serialNumber: "",
  modelName: "",
  manufacturer: "",
  currentStatus: "Active" as AssetStatusOption,
  assignedUserId: 0 as number | null,
  department: "",
  location: "Lab",
  purchaseDate: "",
  warrantyDate: "",
  image: null as string | null,
};