import { Button } from "../ui/button";
import { useTranslation } from "@/lib/i18n/react";

interface FormActionsProps {
  isSubmitting: boolean;
  disableSubmit?: boolean;
  onCancel: () => void;
}

export default function FormActions({ isSubmitting, disableSubmit, onCancel }: FormActionsProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" disabled={isSubmitting || disableSubmit} data-test-id="new-plant-save-button">
        {isSubmitting ? t("common.saving") : t("common.save")}
      </Button>
      <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
        {t("common.cancel")}
      </Button>
    </div>
  );
}
