import { toast } from "@heroui/react";
import { ApiError } from "./api";

type Tone = "info" | "success" | "warning" | "danger";

export function notify(tone: Tone, title: string, description?: string, timeout = 4500) {
  const options = { description, timeout };
  if (tone === "success") toast.success(title, options);
  else if (tone === "warning") toast.warning(title, options);
  else if (tone === "danger") toast.danger(title, options);
  else toast.info(title, options);
}

export function notifyError(error: unknown, title = "Nie udało się") {
  const message = error instanceof ApiError || error instanceof Error ? error.message : String(error);
  notify("danger", title, message, 6000);
}
