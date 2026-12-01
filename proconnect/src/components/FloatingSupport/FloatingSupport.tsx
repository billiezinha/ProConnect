"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import {
  PROCONNECT_WHATSAPP_DISPLAY,
  getSupportWhatsAppUrl,
} from "@/config/support";
import styles from "./FloatingSupport.module.css";

export default function FloatingSupport() {
  const pathname = usePathname();

  if (
    pathname === "/login" ||
    pathname === "/cadastro-usuario" ||
    pathname === "/chat"
  ) {
    return null;
  }

  return (
    <a
      href={getSupportWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.floatingSupport}
      title={`Suporte ProConnect no WhatsApp (${PROCONNECT_WHATSAPP_DISPLAY})`}
      aria-label="Falar com o suporte do ProConnect no WhatsApp"
    >
      <FaWhatsapp size={26} className={styles.icon} />
      <span className={styles.label}>Suporte</span>
    </a>
  );
}
