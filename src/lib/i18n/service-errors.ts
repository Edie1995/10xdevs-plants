import type { MessageKey, Translator } from "./index";

/** Services throw domain errors with English messages (used in logs); routes translate them for the user. */
const SERVICE_MESSAGE_KEYS: Record<string, MessageKey> = {
  "Resource not found.": "api.resourceNotFound",
  "Plant not found.": "api.plantNotFound",
  "Disease not found.": "api.diseaseNotFound",
  "Disease could not be created.": "api.diseaseNotCreated",
  "Invalid performed_at date.": "api.invalidPerformedAt",
  "performed_at cannot be in the future.": "api.performedAtInFuture",
  "Seasonal schedule is missing for this plant.": "api.scheduleMissing",
  "Plant schedules are incomplete.": "api.scheduleIncomplete",
  "Fertilizing disabled for this season": "care.fertilizingDisabled",
};

export const translateServiceError = (t: Translator, error: Error) =>
  t(SERVICE_MESSAGE_KEYS[error.message] ?? "api.serverError");
