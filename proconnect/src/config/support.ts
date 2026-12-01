export const PROCONNECT_WHATSAPP_NUMBER = "5589988188846";
export const PROCONNECT_WHATSAPP_DISPLAY = "(89) 98818-8846";

export function getSupportWhatsAppUrl(mensagem?: string): string {
  const textoPadrao =
    mensagem ||
    "Olá! Preciso de ajuda com o suporte do ProConnect.";
  return `https://wa.me/${PROCONNECT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    textoPadrao
  )}`;
}
