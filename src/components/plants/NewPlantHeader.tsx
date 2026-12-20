import { useTranslation } from "@/lib/i18n/react";

export default function NewPlantHeader() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">{t("newPlant.title")}</h1>
        <p className="mt-1 text-sm text-neutral-600">{t("newPlant.description")}</p>
      </div>
    </div>
  );
}
