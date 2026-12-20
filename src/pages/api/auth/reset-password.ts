import type { APIRoute } from "astro";
import { z } from "zod";

import type { Json } from "../../../db/database.types.ts";
import type { ApiResponseDto } from "../../../types.ts";
import { getTranslator } from "../../../lib/i18n/index.ts";
import { createZodErrorMap } from "../../../lib/i18n/zod.ts";

export const prerender = false;

const resetPasswordSchema = z
  .object({
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    params: { messageKey: "auth.passwordsMismatch" },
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

export const POST: APIRoute = async ({ request, locals }) => {
  const t = getTranslator(locals.locale);
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return errorResponse(400, "invalid_json", t("api.invalidJson"));
  }

  const parsed = resetPasswordSchema.safeParse(payload, { errorMap: createZodErrorMap(t) });
  if (!parsed.success) {
    return errorResponse(400, "validation_error", t("validation.formErrors"), parsed.error.flatten() as Json);
  }

  const { password } = parsed.data;
  const { error } = await locals.supabase.auth.updateUser({ password });

  if (error) {
    if (error.status === 401) {
      return errorResponse(401, "unauthorized", t("api.sessionExpired"));
    }

    return errorResponse(500, "server_error", t("common.somethingWrongRetry"));
  }

  return jsonResponse(200, {
    success: true,
    data: null,
    error: null,
    message: t("api.passwordUpdated"),
  });
};
