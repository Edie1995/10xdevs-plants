import type { PlantCardVM } from "../../lib/dashboard/dashboard-viewmodel";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import PlantCard from "../plants/PlantCard";
import { useTranslation } from "@/lib/i18n/react";

interface RequiresAttentionSectionProps {
  items: PlantCardVM[];
  onCareActionCompleted: () => void;
  onOpenScheduleCta: (plantId: string) => void;
}

export default function RequiresAttentionSection(props: RequiresAttentionSectionProps) {
  const { t } = useTranslation();

  if (!props.items.length) {
    return null;
  }

  return (
    <section className="mt-10" data-test-id="requires-attention-section">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-emerald-800" data-test-id="requires-attention-title">
            {t("dashboard.requiresAttention")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2" data-test-id="requires-attention-list">
            {props.items.map((plant) => (
              <PlantCard
                key={plant.id}
                plant={plant}
                onCareActionCompleted={props.onCareActionCompleted}
                onNavigateToSchedule={props.onOpenScheduleCta}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
