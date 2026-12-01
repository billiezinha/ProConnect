import api from "./api";

export type AssinaturaTipo = "mensal" | "anual";
export type StatusAssinaturaResumo = "ativa" | "expirada" | "cancelada" | "nenhuma";

export interface UltimoPagamentoInfo {
  id: number;
  mpPaymentId?: string | null;
  valor: number;
  status: string;
  metodoPagamento?: string | null;
  criadoEm: string;
}

export interface AssinaturaDetalhe {
  id: number;
  tipo: AssinaturaTipo;
  status: string;
  inicioEm?: string | null;
  expiraEm?: string | null;
  canceladoEm?: string | null;
  duracao?: string;
  descricao?: string;
  valorPlano?: number;
  valorExibicao?: number;
  ultimoPagamento?: UltimoPagamentoInfo | null;
}

export interface StatusAssinaturaResponse {
  plano: "free" | "premium";
  statusAssinatura: StatusAssinaturaResumo;
  precisaRenovar: boolean;
  proximoVencimento: boolean;
  expirada: boolean;
  diasRestantes: number;
  assinatura: AssinaturaDetalhe | null;
  ultimaAssinatura: AssinaturaDetalhe | null;
}

export interface CriarAssinaturaResponse {
  url: string;
  preferenceId?: string;
  assinaturaId?: number;
  tipo?: AssinaturaTipo;
  valor?: number;
}

export async function getMinhaAssinatura(): Promise<StatusAssinaturaResponse> {
  const resp = await api.get<StatusAssinaturaResponse>("/assinatura");
  const data = resp.data;

  // Compatibilidade caso a API em produção ainda retorne o formato antigo sem os novos campos
  const assinatura = data.assinatura ?? null;
  const ultimaAssinatura = data.ultimaAssinatura ?? assinatura;
  const expiraEm = assinatura?.expiraEm ? new Date(assinatura.expiraEm) : null;
  const agora = new Date();
  const expirouLocal = Boolean(expiraEm && expiraEm.getTime() <= agora.getTime());

  const diasRestantes =
    typeof data.diasRestantes === "number"
      ? data.diasRestantes
      : expiraEm && !expirouLocal
      ? Math.ceil((expiraEm.getTime() - agora.getTime()) / (1000 * 60 * 60 * 24))
      : 0;

  const statusAssinatura: StatusAssinaturaResumo =
    data.statusAssinatura ??
    (expirouLocal
      ? "expirada"
      : assinatura?.status === "ativa"
      ? "ativa"
      : ultimaAssinatura?.status === "expirada"
      ? "expirada"
      : ultimaAssinatura?.status === "cancelada"
      ? "cancelada"
      : "nenhuma");

  const expirada =
    typeof data.expirada === "boolean"
      ? data.expirada
      : statusAssinatura === "expirada";

  const proximoVencimento =
    typeof data.proximoVencimento === "boolean"
      ? data.proximoVencimento
      : statusAssinatura === "ativa" && diasRestantes <= 7;

  const precisaRenovar =
    typeof data.precisaRenovar === "boolean"
      ? data.precisaRenovar
      : expirada || proximoVencimento;

  return {
    plano: expirouLocal ? "free" : data.plano,
    statusAssinatura,
    precisaRenovar,
    proximoVencimento,
    expirada,
    diasRestantes,
    assinatura: expirouLocal ? null : assinatura,
    ultimaAssinatura,
  };
}

export async function criarAssinatura(
  tipo: AssinaturaTipo
): Promise<CriarAssinaturaResponse> {
  const resp = await api.post<CriarAssinaturaResponse>("/assinatura/criar", {
    tipo,
  });
  return resp.data;
}

export async function cancelarAssinatura(): Promise<{ message: string }> {
  const resp = await api.patch<{ message: string }>("/assinatura/cancelar");
  return resp.data;
}

export function formatarMetodoPagamento(metodo?: string | null): string {
  if (!metodo) return "Mercado Pago";
  switch (metodo.toLowerCase()) {
    case "credit_card":
      return "Cartão de Crédito";
    case "debit_card":
      return "Cartão de Débito";
    case "bank_transfer":
    case "pix":
      return "Pix";
    case "ticket":
      return "Boleto Bancário";
    case "account_money":
      return "Saldo Mercado Pago";
    default:
      return metodo;
  }
}

export function formatarDataBR(data?: string | null): string {
  if (!data) return "—";
  return new Date(data).toLocaleDateString("pt-BR");
}

export function formatarMoedaBRL(valor?: number | null): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor ?? 0);
}
