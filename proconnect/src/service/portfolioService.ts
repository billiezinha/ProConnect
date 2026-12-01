import api from "./api";

// Interface para fotos e vídeos do portfólio
export interface PortfolioFoto {
  id: number;
  url: string;
  servicoId: number;
  usuarioId: number;
  criadoEm: string;
  tipo?: "imagem" | "video";
}

export async function getPortfolioByServico(
  servicoId: number
): Promise<PortfolioFoto[]> {
  const { data } = await api.get<PortfolioFoto[]>(`/portfolio/${servicoId}`);
  return data;
}

// Upload de foto ou vídeo com timeout maior para vídeos até 50MB
export async function uploadFotoPortfolio(
  formData: FormData
): Promise<PortfolioFoto> {
  const { data } = await api.post<PortfolioFoto>("/portfolio", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000,
  });
  return data;
}

export async function deleteFotoPortfolio(id: number): Promise<void> {
  await api.delete(`/portfolio/${id}`);
}
