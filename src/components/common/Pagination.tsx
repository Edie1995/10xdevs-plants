import { Button } from "../ui/button";
import { useTranslation } from "@/lib/i18n/react";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  const { t } = useTranslation();

  if (totalPages <= 1) {
    return null;
  }

  const handlePrev = () => {
    if (page > 1) {
      onPageChange(page - 1);
    }
  };

  const handleNext = () => {
    if (page < totalPages) {
      onPageChange(page + 1);
    }
  };

  return (
    <div className="mt-6 flex items-center justify-between gap-4">
      <Button type="button" variant="outline" onClick={handlePrev} disabled={page <= 1}>
        {t("common.previous")}
      </Button>
      <span className="text-sm text-neutral-600">{t("common.pageOf", { page, total: totalPages })}</span>
      <Button type="button" variant="outline" onClick={handleNext} disabled={page >= totalPages}>
        {t("common.next")}
      </Button>
    </div>
  );
}
