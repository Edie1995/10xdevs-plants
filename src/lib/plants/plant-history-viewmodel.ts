import type { CareActionType, CareLogDto } from "../../types";
import { formatDisplayDate } from "../date/format";
import type { MessageKey } from "@/lib/i18n";

export interface CareActionsFilterVM {
  actionType: "all" | CareActionType;
  limit: number;
}

export interface CareActionRowVM {
  id: string;
  actionTypeKey: MessageKey;
  performedAtDisplay: string;
}

export const mapCareLogToRow = (entry: CareLogDto): CareActionRowVM => ({
  id: entry.id,
  actionTypeKey: entry.action_type === "watering" ? "care.watering" : "care.fertilizing",
  performedAtDisplay: formatDisplayDate(entry.performed_at),
});
