"use client";

import { useEffect } from "react";

/** Opens WhatsApp once after checkout. The flag is removed first, so "back" does not open it again. */
export function useWhatsappRedirect(link: string | null) {
  useEffect(() => {
    if (!link) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("whatsapp")) return;
    url.searchParams.delete("whatsapp");
    window.history.replaceState(window.history.state, "", url);
    window.location.assign(link);
  }, [link]);
}
