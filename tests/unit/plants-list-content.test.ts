import { describe, expect, it } from "vitest";

import type { PlantCardVM } from "../../src/lib/dashboard/dashboard-viewmodel";
import { buildSections, shouldShowSkeletons } from "../../src/components/plants/PlantsListContent";

const buildPlant = (overrides: Partial<PlantCardVM>): PlantCardVM => ({
  id: "plant-1",
  name: "Monstera",
  iconKey: null,
  colorHex: null,
  difficulty: "easy",
  statusPriority: 2,
  statusKey: "status.ok",
  statusTone: "neutral",
  nextWateringAt: null,
  nextFertilizingAt: null,
  nextWateringDisplay: "-",
  nextFertilizingDisplay: "-",
  dueDatesTone: {
    watering: "none",
    fertilizing: "none",
  },
  links: {
    detailsHref: "/app/plants/plant-1",
    scheduleHref: "/app/plants/plant-1?tab=schedule",
  },
  ...overrides,
});

describe("PlantsListContent.buildSections", () => {
  it("returns an empty array for empty input", () => {
    const result = buildSections([]);

    expect(result).toEqual([]);
  });

  it("groups items by statusPriority and keeps section order", () => {
    const items: PlantCardVM[] = [
      buildPlant({ id: "urgent-1", statusPriority: 0, statusKey: "status.urgent", statusTone: "danger" }),
      buildPlant({ id: "ok-1", statusPriority: 2, statusKey: "status.ok", statusTone: "neutral" }),
      buildPlant({ id: "today-1", statusPriority: 1, statusKey: "status.today", statusTone: "warning" }),
      buildPlant({ id: "urgent-2", statusPriority: 0, statusKey: "status.urgent", statusTone: "danger" }),
    ];

    const result = buildSections(items);

    expect(
      result.map((section) => ({
        id: section.id,
        titleKey: section.titleKey,
        items: section.items.map((plant) => plant.id),
      }))
    ).toMatchInlineSnapshot(`
      [
        {
          "id": "urgent",
          "items": [
            "urgent-1",
            "urgent-2",
          ],
          "titleKey": "status.urgent",
        },
        {
          "id": "today",
          "items": [
            "today-1",
          ],
          "titleKey": "status.today",
        },
        {
          "id": "ok",
          "items": [
            "ok-1",
          ],
          "titleKey": "status.ok",
        },
      ]
    `);
  });

  it("filters out empty sections when only one priority exists", () => {
    const items: PlantCardVM[] = [
      buildPlant({ id: "today-1", statusPriority: 1, statusKey: "status.today", statusTone: "warning" }),
      buildPlant({ id: "today-2", statusPriority: 1, statusKey: "status.today", statusTone: "warning" }),
    ];

    const result = buildSections(items);

    expect(result.map((section) => section.id)).toEqual(["today"]);
    expect(result[0]?.items.map((plant) => plant.id)).toEqual(["today-1", "today-2"]);
  });
});

describe("PlantsListContent.shouldShowSkeletons", () => {
  it("returns true when loading, empty list, and no empty state", () => {
    const result = shouldShowSkeletons({
      isLoading: true,
      items: [],
      emptyState: undefined,
    });

    expect(result).toBe(true);
  });

  it("returns false when items exist even if loading", () => {
    const result = shouldShowSkeletons({
      isLoading: true,
      items: [buildPlant({ id: "plant-1" })],
      emptyState: undefined,
    });

    expect(result).toBe(false);
  });

  it("returns false when not loading", () => {
    const result = shouldShowSkeletons({
      isLoading: false,
      items: [],
      emptyState: undefined,
    });

    expect(result).toBe(false);
  });

  it("returns false when empty state is provided", () => {
    const result = shouldShowSkeletons({
      isLoading: true,
      items: [],
      emptyState: {
        title: "Brak roslin",
        primaryAction: {
          label: "Dodaj",
          href: "/app/plants/new",
        },
      },
    });

    expect(result).toBe(false);
  });
});
