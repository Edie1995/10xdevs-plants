import { useEffect } from "react";

import { toast } from "sonner";
import { useTranslation, withI18n } from "@/lib/i18n/react";
import type { MessageKey } from "@/lib/i18n";

const TOAST_MESSAGES: Record<string, { type: "error" | "success" | "info"; messageKey: MessageKey }> = {
  "auth-required": {
    type: "error",
    messageKey: "auth.toast.required",
  },
  "confirm-email-sent": {
    type: "success",
    messageKey: "auth.confirmEmailSent",
  },
  "auth-callback-failed": {
    type: "error",
    messageKey: "auth.toast.callbackFailed",
  },
};

function AuthToastListener() {
  const { t } = useTranslation();
  useEffect(() => {
    const url = new URL(window.location.href);
    const toastKey = url.searchParams.get("toast");
    if (!toastKey) {
      return;
    }

    const payload = TOAST_MESSAGES[toastKey];
    if (!payload) {
      return;
    }

    const message = t(payload.messageKey);

    window.setTimeout(() => {
      if (payload.type === "success") {
        toast.success(message);
      } else if (payload.type === "info") {
        toast.info(message);
      } else {
        toast.error(message);
      }
    }, 150);

    url.searchParams.delete("toast");
    window.history.replaceState({}, "", url.toString());
  }, [t]);

  return null;
}

export default withI18n(AuthToastListener);
