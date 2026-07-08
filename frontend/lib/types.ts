export type RawRow = Record<string, string>;

export const CRM_STATUS_VALUES = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const;

export const DATA_SOURCE_VALUES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const;

export interface CrmRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
}

export interface SuccessRecord extends CrmRecord {
  sourceIndex: number;
}

export interface SkippedRecord {
  sourceIndex: number;
  reason: string;
  rawRow: RawRow;
}

export interface ParseResponse {
  headers: string[];
  rows: RawRow[];
  totalRows: number;
  fileName: string;
}

export interface BatchOutcome {
  success: SuccessRecord[];
  skipped: SkippedRecord[];
}

export type Stage = "upload" | "preview" | "processing" | "results";

export const CRM_FIELD_ORDER: (keyof CrmRecord)[] = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
];
