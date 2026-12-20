import type { DiseaseCommand, DiseaseDto, DiseaseUpdateCommand } from "../../types";
import { defaultTranslator, type Translator } from "@/lib/i18n";

export interface DiseaseDraftVM {
  name: string;
  symptoms: string | null;
  advice: string | null;
}

export interface DiseaseErrorsVM {
  fields?: { name?: string; symptoms?: string; advice?: string };
  form?: string;
}

export interface InlineConfirmStateVM {
  armedAt: number | null;
  expiresAt: number | null;
}

export interface DiseaseItemVM {
  id: string;
  data: DiseaseDto;
  isOpen: boolean;
  mode: "read" | "edit";
  draft: DiseaseDraftVM;
  errors: DiseaseErrorsVM | null;
  isSaving: boolean;
  deleteConfirm: InlineConfirmStateVM;
}

const normalizeOptionalString = (value: string | null | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export const mapDiseaseToDraft = (disease: DiseaseDto): DiseaseDraftVM => ({
  name: disease.name ?? "",
  symptoms: disease.symptoms ?? null,
  advice: disease.advice ?? null,
});

export const mapDraftToCreateCommand = (draft: DiseaseDraftVM): DiseaseCommand => ({
  name: draft.name.trim(),
  symptoms: normalizeOptionalString(draft.symptoms),
  advice: normalizeOptionalString(draft.advice),
});

export const mapDraftToUpdateCommand = (draft: DiseaseDraftVM): DiseaseUpdateCommand => ({
  name: draft.name.trim(),
  symptoms: normalizeOptionalString(draft.symptoms),
  advice: normalizeOptionalString(draft.advice),
});

export const validateDiseaseDraft = (
  draft: DiseaseDraftVM,
  t: Translator = defaultTranslator
): DiseaseErrorsVM | null => {
  const errors: DiseaseErrorsVM = { fields: {} };
  const fields = errors.fields ?? {};
  errors.fields = fields;

  const name = draft.name.trim();
  if (!name) {
    fields.name = t("validation.diseaseNameRequired");
  } else if (name.length > 50) {
    fields.name = t("validation.maxLength", { max: 50 });
  }

  if (draft.symptoms && draft.symptoms.trim().length > 2000) {
    fields.symptoms = t("validation.maxLength", { max: 2000 });
  }
  if (draft.advice && draft.advice.trim().length > 2000) {
    fields.advice = t("validation.maxLength", { max: 2000 });
  }

  const hasErrors = Boolean(errors.form) || Object.keys(errors.fields ?? {}).length > 0;
  return hasErrors ? errors : null;
};

export const mapDiseaseApiErrors = (details: unknown): DiseaseErrorsVM | null => {
  const payload = details as { fieldErrors?: Record<string, string[]>; formErrors?: string[] } | null;
  if (!payload) {
    return null;
  }

  const errors: DiseaseErrorsVM = { fields: {} };
  const fields = errors.fields ?? {};
  errors.fields = fields;

  if (payload.formErrors && payload.formErrors.length > 0) {
    errors.form = payload.formErrors[0];
  }

  Object.entries(payload.fieldErrors ?? {}).forEach(([field, messages]) => {
    const message = messages?.[0];
    if (!message) {
      return;
    }
    if (field === "name" || field === "symptoms" || field === "advice") {
      fields[field] = message;
    }
  });

  const hasErrors = Boolean(errors.form) || Object.keys(errors.fields ?? {}).length > 0;
  return hasErrors ? errors : null;
};

export const createInlineConfirmState = (): InlineConfirmStateVM => ({
  armedAt: null,
  expiresAt: null,
});
