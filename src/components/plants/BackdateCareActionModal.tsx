import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import type { ApiErrorViewModel } from "../../lib/api/api-client";
import { apiPost } from "../../lib/api/api-client";
import type { CareActionCreateCommand, CareActionResultDto } from "../../types";
import type { PlantScheduleStateVM } from "../../lib/dashboard/dashboard-viewmodel";
import { formatUtcDateOnly, parseDateOnlyToUtc, toUtcDateOnly } from "../../lib/services/care-schedule.utils";
import { isFertilizingDisabledForDate } from "../../lib/dashboard/schedule.utils";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/react";

type CareActionType = "watering" | "fertilizing";

interface BackdateCareActionModalProps {
  open: boolean;
  actionType: CareActionType;
  plantId: string;
  scheduleState: PlantScheduleStateVM;
  onOpenChange: (open: boolean) => void;
  onSubmitted: () => void;
  onError: (error: ApiErrorViewModel) => void;
  dataTestIdPrefix?: string;
}

export default function BackdateCareActionModal({
  open,
  actionType,
  plantId,
  scheduleState,
  onOpenChange,
  onSubmitted,
  onError,
  dataTestIdPrefix,
}: BackdateCareActionModalProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState<string>(() => formatUtcDateOnly(toUtcDateOnly(new Date())));
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setInlineError(null);
      setIsSubmitting(false);
    }
  }, [open]);

  const maxDate = useMemo(() => formatUtcDateOnly(toUtcDateOnly(new Date())), []);

  const scheduleBlocking = scheduleState.status === "missing" || scheduleState.status === "incomplete";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = parseDateOnlyToUtc(value);
    if (!parsed) {
      setInlineError(t("care.invalidDate"));
      return;
    }

    if (parsed.getTime() > toUtcDateOnly(new Date()).getTime()) {
      setInlineError(t("care.futureDateSelected"));
      return;
    }

    if (scheduleBlocking) {
      setInlineError(t("care.scheduleRequired"));
      return;
    }

    if (actionType === "fertilizing" && scheduleState.status === "ready") {
      const disabled = isFertilizingDisabledForDate(scheduleState.schedules, parsed);
      if (disabled) {
        setInlineError(t("care.fertilizingDisabled"));
        return;
      }
    }

    setInlineError(null);
    setIsSubmitting(true);
    const payload: CareActionCreateCommand = {
      action_type: actionType,
      performed_at: value,
    };
    const result = await apiPost<CareActionResultDto>(`/api/plants/${plantId}/care-actions`, payload);
    setIsSubmitting(false);

    if (result.error) {
      if (result.error.code === "performed_at_in_future") {
        setInlineError(t("care.futureDateSelected"));
        return;
      }

      if (result.error.code === "fertilizing_disabled") {
        setInlineError(t("care.fertilizingDisabled"));
        return;
      }

      if (result.error.code === "schedule_missing") {
        setInlineError(t("care.scheduleRequired"));
        return;
      }

      onError(result.error);
      return;
    }

    onOpenChange(false);
    toast.success(t("care.actionSaved"));
    onSubmitted();
  };

  const testIdBase = dataTestIdPrefix ? `${dataTestIdPrefix}-${actionType}` : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-test-id={testIdBase ? `${testIdBase}-modal` : undefined}>
        <DialogHeader>
          <DialogTitle>
            {actionType === "watering" ? t("care.wateringDateTitle") : t("care.fertilizingDateTitle")}
          </DialogTitle>
          <DialogDescription>{t("care.backdateDescription")}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-2 text-sm text-neutral-700">
            {t("care.date")}
            <input
              type="date"
              value={value}
              max={maxDate}
              className="rounded-md border border-neutral-200 px-3 py-2 text-sm text-neutral-900"
              onChange={(event) => setValue(event.target.value)}
              required
              data-test-id={testIdBase ? `${testIdBase}-date-input` : undefined}
            />
          </label>
          {inlineError ? <p className="text-sm text-red-600">{inlineError}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              data-test-id={testIdBase ? `${testIdBase}-submit` : undefined}
            >
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
