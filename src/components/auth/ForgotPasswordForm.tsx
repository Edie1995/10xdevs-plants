import { useId, useState } from "react";
import type { FormEvent } from "react";

import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { apiPost } from "../../lib/api/api-client";
import AuthFormShell from "./AuthFormShell";
import { useTranslation, withI18n } from "@/lib/i18n/react";

interface ForgotPasswordErrors {
  email?: string;
}

const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

function ForgotPasswordForm() {
  const { t } = useTranslation();
  const emailId = useId();
  const emailErrorId = useId();

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<ForgotPasswordErrors>({});
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const nextErrors: ForgotPasswordErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = t("auth.emailRequired");
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = t("auth.emailInvalid");
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    const result = await apiPost("/api/auth/forgot-password", { email: trimmedEmail });
    setIsSubmitting(false);

    if (result.error) {
      setFormError(result.error.message ?? t("common.unexpectedError"));
      return;
    }

    toast.success(t("auth.forgot.sent"));
    setSent(true);
  };

  return (
    <AuthFormShell
      title={t("auth.forgot.title")}
      description={t("auth.forgot.description")}
      footer={
        <span>
          {t("auth.forgot.remember")}{" "}
          <a href="/auth/login" className="font-medium text-neutral-900 underline-offset-4 hover:underline">
            {t("auth.forgot.back")}
          </a>
          .
        </span>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <p className="text-sm text-red-600" role="alert">
            {formError}
          </p>
        ) : null}
        <div className="space-y-1">
          <label htmlFor={emailId} className="text-sm font-medium text-neutral-800">
            {t("auth.email")}
          </label>
          <Input
            id={emailId}
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t("auth.emailPlaceholder")}
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? emailErrorId : undefined}
          />
          {errors.email ? (
            <p id={emailErrorId} className="text-xs text-red-600" role="alert">
              {errors.email}
            </p>
          ) : null}
        </div>
        {sent ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {t("auth.forgot.sent")}
          </div>
        ) : null}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
        </Button>
      </form>
    </AuthFormShell>
  );
}

export default withI18n(ForgotPasswordForm);
