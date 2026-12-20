import type { APIRoute } from "astro";
import { z } from "zod";

import type { Json } from "../../../db/database.types.ts";
import type { ApiResponseDto, UserProfileDto } from "../../../types.ts";
import { getTranslator, type Translator } from "../../../lib/i18n/index.ts";
import { createZodErrorMap } from "../../../lib/i18n/zod.ts";

export const prerender = false;

const registerSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
    redirectTo: z.string().optional(),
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

const mapRegisterError = (error: { status?: number; code?: string; message?: string }, t: Translator) => {
  if (error.status === 409) {
    return {
      status: 409,
      code: "email_already_in_use",
      message: t("api.emailInUse"),
      details: { db_code: error.code },
    };
  }

  if (error.status === 429) {
    return {
      status: 429,
      code: "rate_limited",
      message: t("api.rateLimited"),
      details: { db_code: error.code },
    };
  }

  if (error.status === 400) {
    return {
      status: 400,
      code: "bad_request",
      message: t(error.code === "weak_password" ? "api.weakPassword" : "api.invalidData"),
      details: { db_code: error.code },
    };
  }

  return {
    status: 500,
    code: "server_error",
    message: t("common.somethingWrongRetry"),
    details: { db_code: error.code },
  };
};

export const POST: APIRoute = async ({ request, locals, url }) => {
  const t = getTranslator(locals.locale);
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return errorResponse(400, "invalid_json", t("api.invalidJson"));
  }

  const parsed = registerSchema.safeParse(payload, { errorMap: createZodErrorMap(t) });
  if (!parsed.success) {
    return errorResponse(400, "validation_error", t("validation.formErrors"), parsed.error.flatten() as Json);
  }

  const { email, password } = parsed.data;

  const siteUrl = (import.meta.env.PUBLIC_SITE_URL ?? "").trim().replace(/\/$/, "") || url.origin;
  const { data, error } = await locals.supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });

  if (error) {
    const mapped = mapRegisterError(error, t);
    return errorResponse(mapped.status, mapped.code, mapped.message, mapped.details);
  }

  if (!data.user) {
    return errorResponse(500, "server_error", t("common.somethingWrongRetry"));
  }

  if (data.session) {
    await locals.supabase.auth.signOut();
  }

  const user: UserProfileDto = {
    id: data.user.id,
    email: data.user.email ?? "",
    created_at: data.user.created_at,
    user_metadata: data.user.user_metadata ?? {},
  };

  return jsonResponse(200, {
    success: true,
    data: { user, session_active: false },
    error: null,
  });
};
