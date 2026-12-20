import type { DashboardStatsVM } from "../../lib/dashboard/dashboard-viewmodel";
import { Card, CardContent } from "../ui/card";
import { useTranslation } from "@/lib/i18n/react";

interface DashboardStatsProps {
  stats: DashboardStatsVM;
  isLoading?: boolean;
}

export default function DashboardStats({ stats, isLoading }: DashboardStatsProps) {
  const { t } = useTranslation();
  const tiles = [
    { id: "wszystkie", label: t("dashboard.stats.all"), value: stats.totalPlants },
    { id: "pilne", label: t("status.urgent"), value: stats.urgent },
    { id: "na-dzis", label: t("dashboard.stats.today"), value: stats.warning },
  ];

  return (
    <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3" data-test-id="dashboard-stats">
      {tiles.map((tile) => (
        <Card key={tile.id} data-test-id={`dashboard-stat-${tile.id}`}>
          <CardContent className="px-5 py-4">
            <p className="text-xs uppercase tracking-wide text-neutral-500">{tile.label}</p>
            <p
              className="mt-3 text-2xl font-semibold text-neutral-900"
              data-test-id={`dashboard-stat-value-${tile.id}`}
            >
              {isLoading ? "—" : tile.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
