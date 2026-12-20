import type { APIRoute } from "astro";
import { z } from "zod";

import type { Json } from "../../db/database.types.ts";
import { createPlantCard, listPlantCards } from "../../lib/services/plant-card.service.ts";
import type { ApiResponseDto, PlantCardCreateCommand } from "../../types.ts";
import { getTranslator, type Translator } from "../../lib/i18n/index.ts";
import { createZodErrorMap } from "../../lib/i18n/zod.ts";

export const prerender = false;

const scheduleSchema = z.object({
  season: z.enum(["spring", "summer", "autumn", "winter"]),
  watering_interval: z.number().int().min(0).max(365),
  fertilizing_interval: z.number().int().min(0).max(365),
});

const diseaseSchema = z.object({
  name: z.string().trim().min(1).max(50),
  symptoms: z.string().trim().max(2000).optional(),
  advice: z.string().trim().max(2000).optional(),
});

const plantCardCreateSchema = z.object({
  name: z.string().trim().min(1).max(50),
  soil: z.string().trim().max(200).optional(),
  pot: z.string().trim().max(200).optional(),
  position: z.string().trim().max(50).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  watering_instructions: z.string().trim().max(2000).optional(),
  repotting_instructions: z.string().trim().max(2000).optional(),
  propagation_instructions: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(2000).optional(),
  icon_key: z.string().trim().max(50).optional(),
  color_hex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  schedules: z.array(scheduleSchema).optional(),
  diseases: z.array(diseaseSchema).optional(),
});

const plantListQuerySchema = z.object({
  page: z.preprocess(
    (value) => (value === undefined ? undefined : Number.parseInt(String(value), 10)),
    z.number().int().min(1).default(1)
  ),
  limit: z.preprocess(
    (value) => (value === undefined ? undefined : Number.parseInt(String(value), 10)),
    z.number().int().min(1).max(20).default(20)
  ),
  search: z.string().trim().optional(),
  sort: z.enum(["priority", "name", "created"]).optional().default("priority"),
  direction: z.enum(["asc", "desc"]).optional().default("asc"),
  needs_attention: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true")),
});

const jsonResponse = <T>(status: number, payload: ApiResponseDto<T>): Response =>
  new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });

const errorResponse = (status: number, code: string, message: string, details?: Json): Response =>
  jsonResponse(status, {
    success: false,
    data: null,
    error: {
      code,
      message,
      details,
    },
  });

interface SupabaseErrorMapping {
  status: number;
  code: string;
  message: string;
  details?: Json;
}

const mapSupabaseError = (error: unknown, t: Translator): SupabaseErrorMapping => {
  const supabaseError = error as {
    code?: string;
    message?: string;
    status?: number;
    hint?: string;
  };

  if (supabaseError?.code === "23505") {
    return {
      status: 409,
      code: "duplicate_season",
      message: t("api.duplicateSeason"),
      details: { db_code: supabaseError?.code },
    };
  }

  if (supabaseError?.status === 401) {
    return {
      status: 401,
      code: "unauthorized",
      message: t("api.authRequired"),
      details: { db_code: supabaseError?.code },
    };
  }

  if (supabaseError?.status === 403 || supabaseError?.code === "42501") {
    return {
      status: 403,
      code: "forbidden",
      message: t("api.forbidden"),
      details: { db_code: supabaseError?.code },
    };
  }

  if (supabaseError?.status === 400) {
    return {
      status: 400,
      code: "bad_request",
      message: t("api.invalidRequest"),
      details: { db_code: supabaseError?.code, hint: supabaseError?.hint },
    };
  }

  return {
    status: 500,
    code: "server_error",
    message: t("api.serverError"),
    details: { db_code: supabaseError?.code },
  };
};

export const GET: APIRoute = async ({ url, locals }) => {
  const t = getTranslator(locals.locale);
  const queryParams = Object.fromEntries(url.searchParams.entries());
  const parsed = plantListQuerySchema.safeParse(queryParams, { errorMap: createZodErrorMap(t) });

  if (!parsed.success) {
    return errorResponse(400, "validation_error", t("api.invalidQueryParams"), parsed.error.flatten() as Json);
  }

  const userId = locals.user?.id;
  if (!userId) {
    return errorResponse(401, "unauthorized", t("api.authRequired"));
  }

  try {
    const result = await listPlantCards(locals.supabase, userId, parsed.data);
    return jsonResponse(200, {
      success: true,
      data: result.items,
      error: null,
      pagination: result.pagination,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to list plant cards.", error);
    const mapped = mapSupabaseError(error, t);
    return errorResponse(mapped.status, mapped.code, mapped.message, mapped.details);
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  const t = getTranslator(locals.locale);
  let rawPayload: unknown;

  try {
    rawPayload = await request.json();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Invalid JSON body.", error);
    return errorResponse(400, "invalid_json", t("api.invalidJson"));
  }

  const parsed = plantCardCreateSchema.safeParse(rawPayload, { errorMap: createZodErrorMap(t) });

  if (!parsed.success) {
    return errorResponse(400, "validation_error", t("api.invalidPayload"), parsed.error.flatten() as Json);
  }

  const payload = parsed.data as PlantCardCreateCommand;
  const seasons = payload.schedules?.map((schedule) => schedule.season) ?? [];
  const uniqueSeasons = new Set(seasons);

  if (uniqueSeasons.size !== seasons.length) {
    return errorResponse(409, "duplicate_season", t("api.duplicateSeason"));
  }

  const userId = locals.user?.id;
  if (!userId) {
    return errorResponse(401, "unauthorized", t("api.authRequired"));
  }

  try {
    const plantCard = await createPlantCard(locals.supabase, userId, payload);
    return jsonResponse(201, {
      success: true,
      data: plantCard,
      error: null,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to create plant card.", error);
    const mapped = mapSupabaseError(error, t);
    return errorResponse(mapped.status, mapped.code, mapped.message, mapped.details);
  }
};
