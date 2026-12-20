import { useState } from "react";
import { toast } from "sonner";

import { apiDelete, type ApiErrorViewModel } from "../../lib/api/api-client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import type { PlantCardVM } from "../../lib/dashboard/dashboard-viewmodel";
import { useTranslation } from "@/lib/i18n/react";

interface ConfirmDeletePlantDialogProps {
  open: boolean;
  plant: Pick<PlantCardVM, "id" | "name"> | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
  onError?: (error: ApiErrorViewModel) => void;
}

export default function ConfirmDeletePlantDialog({
  open,
  plant,
  onOpenChange,
  onDeleted,
  onError,
}: ConfirmDeletePlantDialogProps) {
  const { t } = useTranslation();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!plant || isDeleting) {
      return;
    }

    setIsDeleting(true);
    const result = await apiDelete<null>(`/api/plants/${plant.id}`);
    setIsDeleting(false);

    if (result.error) {
      if (result.error.httpStatus === 401) {
        const redirectTo = encodeURIComponent(window.location.href);
        window.location.href = `/auth/login?redirectTo=${redirectTo}`;
        return;
      }

      if (
        result.error.httpStatus === 403 ||
        result.error.httpStatus === 404 ||
        result.error.code === "plant_not_found"
      ) {
        toast(t("plant.delete.missing"));
        onDeleted();
        onOpenChange(false);
        return;
      }

      if (result.error.httpStatus === 400) {
        toast.error(t("plant.delete.failedRefresh"));
        onError?.(result.error);
        return;
      }

      if (result.error.httpStatus && result.error.httpStatus >= 500) {
        toast.error(t("plant.delete.failed"));
      }

      onError?.(result.error);
      return;
    }

    toast.success(t("plant.delete.success"));
    onDeleted();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("plant.delete.title")}</DialogTitle>
          <DialogDescription>
            {t("plant.delete.irreversible")}
            {plant ? ` ${t("plant.delete.target", { name: plant.name })}` : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="button" variant="destructive" onClick={handleDelete} disabled={!plant || isDeleting}>
            {isDeleting ? t("common.deleting") : t("common.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
