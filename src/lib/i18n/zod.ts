import { z } from "zod";

import type { MessageKey, Translator } from "./index";

/** Localizes Zod issues, which reach the user through `error.details.fieldErrors`. */
export const createZodErrorMap =
  (t: Translator): z.ZodErrorMap =>
  (issue) => {
    switch (issue.code) {
      case z.ZodIssueCode.invalid_type:
        return { message: t(issue.received === "undefined" ? "validation.required" : "validation.invalidValue") };
      case z.ZodIssueCode.too_small:
        if (issue.type === "string") {
          return { message: t("validation.tooShort", { min: Number(issue.minimum) }) };
        }
        return { message: t("validation.tooSmall", { min: Number(issue.minimum) }) };
      case z.ZodIssueCode.too_big:
        if (issue.type === "string") {
          return { message: t("validation.maxLength", { max: Number(issue.maximum) }) };
        }
        return { message: t("validation.tooBig", { max: Number(issue.maximum) }) };
      case z.ZodIssueCode.invalid_string:
        return { message: t(issue.validation === "email" ? "validation.invalidEmail" : "validation.invalidValue") };
      case z.ZodIssueCode.custom:
        return { message: t((issue.params?.messageKey as MessageKey | undefined) ?? "validation.invalidValue") };
      default:
        return { message: t("validation.invalidValue") };
    }
  };
