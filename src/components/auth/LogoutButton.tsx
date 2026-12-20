import { useState } from "react";

import { toast } from "sonner";
import { apiPost } from "../../lib/api/api-client";
import { Button } from "../ui/button";
import { useTranslation, withI18n } from "@/lib/i18n/react";

function LogoutButton() {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogout = async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    const result = await apiPost("/api/auth/logout");
    setIsSubmitting(false);

    if (result.error) {
      toast.error(result.error.message ?? t("auth.logoutFailed"));
      return;
    }

    toast.success(t("auth.loggedOut"));
    window.location.href = "/";
  };

  return (
    <Button type="button" variant="outline" onClick={handleLogout} disabled={isSubmitting}>
      {isSubmitting ? t("auth.loggingOut") : t("auth.logout")}
    </Button>
  );
}

export default withI18n(LogoutButton);
