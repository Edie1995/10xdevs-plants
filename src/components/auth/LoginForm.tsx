import { useId, useState } from "react";
import type { FormEvent } from "react";

import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { apiPost } from "../../lib/api/api-client";
import AuthFormShell from "./AuthFormShell";
import { useTranslation, withI18n } from "@/lib/i18n/react";

interface LoginFormProps {
  redirectTo?: string;
  initialEmail?: string;
}

interface LoginErrors {
  email?: string;
  password?: string;
}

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

function LoginForm({ redirectTo, initialEmail }: LoginFormProps) {
  const { t } = useTranslation();
  const emailId = useId();
  const passwordId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();

  const [email, setEmail] = useState(initialEmail ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const nextErrors: LoginErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = t("auth.emailRequired");
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = t("auth.emailInvalid");
    }

    if (!password) {
      nextErrors.password = t("auth.passwordRequired");
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    const result = await apiPost<{ user: { id: string } }>("/api/auth/login", {
      email: trimmedEmail,
      password,
      redirectTo,
    });
    setIsSubmitting(false);

    if (result.error) {
      setFormError(result.error.message ?? t("common.unexpectedError"));
      return;
    }

    toast.success(t("auth.login.success"));
    const nextPath = sanitizeRedirectPath(redirectTo) ?? "/app/dashboard";
    window.location.href = nextPath;
  };

  return (
    <AuthFormShell
      title={t("auth.logIn")}
      description={t("auth.login.description")}
      footer={
        <>
          <span>
            {t("auth.login.noAccount")}{" "}
            <a href="/auth/register" className="font-medium text-neutral-900 underline-offset-4 hover:underline">
              {t("auth.createAccountLink")}
            </a>
            .
          </span>
          <a href="/auth/forgot-password" className="font-medium text-neutral-900 underline-offset-4 hover:underline">
            {t("auth.login.forgot")}
          </a>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {redirectTo ? <input type="hidden" name="redirectTo" value={redirectTo} /> : null}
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
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? passwordErrorId : undefined}
          />
          {errors.password ? (
            <p id={passwordErrorId} className="text-xs text-red-600" role="alert">
              {errors.password}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.login.submitting") : t("auth.logIn")}
        </Button>
      </form>
    </AuthFormShell>
  );
}

export default withI18n(LoginForm);
