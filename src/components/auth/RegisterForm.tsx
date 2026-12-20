import { useId, useState } from "react";
import type { FormEvent } from "react";

import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { apiPost } from "../../lib/api/api-client";
import AuthFormShell from "./AuthFormShell";
import { useTranslation, withI18n } from "@/lib/i18n/react";

interface RegisterFormProps {
  redirectTo?: string;
  initialEmail?: string;
}

interface RegisterErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const MIN_PASSWORD_LENGTH = 8;
const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);
const sanitizeRedirectPath = (value?: string) => {
  if (!value) {
    return undefined;
  }

  if (!value.startsWith("/") || value.startsWith("//")) {
    return undefined;
  }

  if (value.includes("..") || value.includes("\\")) {
    return undefined;
  }

  return value;
};

function RegisterForm({ redirectTo, initialEmail }: RegisterFormProps) {
  const { t } = useTranslation();
  const emailId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();
  const confirmPasswordErrorId = useId();

  const [email, setEmail] = useState(initialEmail ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const safeRedirectTo = sanitizeRedirectPath(redirectTo);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const nextErrors: RegisterErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = t("auth.emailRequired");
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = t("auth.emailInvalid");
    }

    if (!password) {
      nextErrors.password = t("auth.passwordRequired");
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = t("auth.passwordTooShort", { min: MIN_PASSWORD_LENGTH });
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = t("auth.confirmPasswordRequired");
    } else if (password && confirmPassword !== password) {
      nextErrors.confirmPassword = t("auth.passwordsMismatch");
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    const result = await apiPost<{ user: { id: string }; session_active: boolean }>("/api/auth/register", {
      email: trimmedEmail,
      password,
      confirmPassword,
      redirectTo: safeRedirectTo,
    });
    setIsSubmitting(false);

    if (result.error) {
      setFormError(result.error.message ?? t("common.unexpectedError"));
      return;
    }

    toast.success(t("auth.register.toast"));
    setConfirmationSent(true);
    window.location.href = `/?toast=confirm-email-sent&email=${encodeURIComponent(trimmedEmail)}`;
  };

  return (
    <AuthFormShell
      title={t("auth.register.title")}
      description={t("auth.register.description")}
      footer={
        <span>
          {t("auth.register.haveAccount")}{" "}
          <a href="/auth/login" className="font-medium text-neutral-900 underline-offset-4 hover:underline">
            {t("auth.logIn")}
          </a>
          .
        </span>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {safeRedirectTo ? <input type="hidden" name="redirectTo" value={safeRedirectTo} /> : null}
        {formError ? (
          <p className="text-sm text-red-600" role="alert">
            {formError}
          </p>
        ) : null}
        {confirmationSent ? (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {t("auth.confirmEmailSent")}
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
        <div className="space-y-1">
          <label htmlFor={passwordId} className="text-sm font-medium text-neutral-800">
            {t("auth.password")}
          </label>
          <Input
            id={passwordId}
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? passwordErrorId : undefined}
          />
          {errors.password ? (
            <p id={passwordErrorId} className="text-xs text-red-600" role="alert">
              {errors.password}
            </p>
          ) : null}
        </div>
        <div className="space-y-1">
          <label htmlFor={confirmPasswordId} className="text-sm font-medium text-neutral-800">
            {t("auth.confirmPassword")}
          </label>
          <Input
            id={confirmPasswordId}
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? confirmPasswordErrorId : undefined}
          />
          {errors.confirmPassword ? (
            <p id={confirmPasswordErrorId} className="text-xs text-red-600" role="alert">
              {errors.confirmPassword}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.register.submitting") : t("auth.register.submit")}
        </Button>
      </form>
    </AuthFormShell>
  );
}

export default withI18n(RegisterForm);
