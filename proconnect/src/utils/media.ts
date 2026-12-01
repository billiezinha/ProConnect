export const PORTFOLIO_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,video/ogg";

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v", ".ogg", ".ogv"];

const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
];

const ALLOWED_VIDEO_MIMES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/ogg",
  "video/x-m4v",
];

export function isVideoFile(file: File): boolean {
  if (file.type) {
    return file.type.toLowerCase().startsWith("video/");
  }
  return isVideoUrl(file.name);
}

export function isVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => clean.endsWith(ext));
}

export function isVideoPortfolioItem(item?: {
  url?: string | null;
  tipo?: string | null;
}): boolean {
  if (!item) return false;
  if (item.tipo === "video") return true;
  if (item.tipo === "imagem") return false;
  return isVideoUrl(item.url);
}

export function validatePortfolioFile(file: File): string | null {
  const mime = (file.type || "").toLowerCase();
  const isImage = ALLOWED_IMAGE_MIMES.includes(mime);
  const isVideo = ALLOWED_VIDEO_MIMES.includes(mime) || (!mime && isVideoUrl(file.name));

  if (!isImage && !isVideo) {
    return "Formato não suportado. Envie imagens (JPG, PNG, WEBP, GIF) ou vídeos (MP4, WEBM, MOV, OGG).";
  }

  if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
    return "O vídeo excede o tamanho máximo de 50MB.";
  }

  if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
    return "A imagem excede o tamanho máximo de 10MB.";
  }

  return null;
}
