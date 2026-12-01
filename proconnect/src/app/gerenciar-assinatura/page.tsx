"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FaArrowLeft,
  FaCreditCard,
  FaStar,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaSyncAlt,
  FaWhatsapp,
  FaHistory,
  FaRocket,
} from "react-icons/fa";
import toast from "react-hot-toast";
import styles from "./page.module.css";
import { getMe } from "@/service/userService";
import {
  getMinhaAssinatura,
  criarAssinatura,
  cancelarAssinatura,
  formatarDataBR,
  formatarMetodoPagamento,
  formatarMoedaBRL,
  StatusAssinaturaResponse,
  AssinaturaTipo,
} from "@/service/assinaturaService";
import { getSupportWhatsAppUrl } from "@/config/support";
import type { User } from "@/interfaces/UserProps";
import { LoadingProfile } from "@/components/loading/Loading";

export default function GerenciarAssinaturaPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [statusData, setStatusData] = useState<StatusAssinaturaResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const carregarDados = async () => {
    try {
      const [userData, assinaturaData] = await Promise.all([
        getMe(),
        getMinhaAssinatura(),
      ]);

      // Se o usuário nunca teve assinatura e não é premium, direciona para escolha de planos
      if (
        userData.plano !== "premium" &&
        !assinaturaData.assinatura &&
        !assinaturaData.ultimaAssinatura
      ) {
        router.replace("/planos");
        return;
      }

      setUser(userData);
      setStatusData(assinaturaData);
    } catch (err: any) {
      if (err?.status === 401 || !localStorage.getItem("token")) {
        router.replace("/login");
      } else {
        toast.error(err?.message || "Não foi possível carregar sua assinatura.");
        router.replace("/planos");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  if (loading) return <LoadingProfile />;
  if (!user || !statusData) return null;

  const detalhes = statusData.assinatura ?? statusData.ultimaAssinatura;
  const isAtiva = statusData.statusAssinatura === "ativa";
  const isExpirada = statusData.statusAssinatura === "expirada";
  const isCancelada = statusData.statusAssinatura === "cancelada";
  const tipoLabel =
    detalhes?.tipo === "anual" ? "ProConnect Anual" : "ProConnect Mensal";
  const periodoLabel = detalhes?.tipo === "anual" ? "12 meses" : "1 mês";

  const handleRenovar = async (tipo: AssinaturaTipo) => {
    setProcessingAction(`renovar-${tipo}`);
    try {
      const resp = await criarAssinatura(tipo);
      if (resp?.url) {
        toast.success("Redirecionando para o pagamento seguro...");
        window.location.href = resp.url;
      } else {
        throw new Error("URL de pagamento não retornada.");
      }
    } catch (error: any) {
      const msg =
        error?.message || "Erro ao iniciar renovação. Tente novamente.";
      if (msg.includes("profissionais") || msg.includes("serviço")) {
        toast.error(
          "Você precisa ter um serviço cadastrado para renovar o plano PRO."
        );
      } else {
        toast.error(msg);
      }
      setProcessingAction(null);
    }
  };

  const handleConfirmCancel = async () => {
    setProcessingAction("cancelar");
    try {
      await cancelarAssinatura();
      toast.success("Assinatura cancelada. Sua conta voltou ao Plano Gratuito.");
      setShowCancelModal(false);
      await carregarDados();
    } catch (error: any) {
      toast.error(error?.message || "Erro ao cancelar assinatura.");
    } finally {
      setProcessingAction(null);
    }
  };

  const whatsappUrl = getSupportWhatsAppUrl(
    `Olá! Sou ${user.nome} (${user.email}) e preciso de suporte com minha assinatura do ProConnect.`
  );

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <button
          className={styles.backBtn}
          onClick={() => router.push("/perfil")}
        >
          <FaArrowLeft /> Voltar
        </button>
        <h1>
          <FaCreditCard /> Gerenciar Assinatura
        </h1>
      </header>

      <main className={styles.content}>
        {isExpirada && (
          <div className={styles.expiredBanner}>
            <FaExclamationTriangle className={styles.bannerIcon} />
            <div>
              <h3>Seu Plano Premium Encerrou</h3>
              <p>
                Seu {tipoLabel} venceu em{" "}
                <strong>{formatarDataBR(detalhes?.expiraEm)}</strong> e sua
                conta voltou para o <strong>Plano Gratuito</strong>. Renove
                abaixo para recuperar o selo Ouro, o Dashboard e o portfólio
                ilimitado.
              </p>
            </div>
          </div>
        )}

        {isAtiva && statusData.proximoVencimento && (
          <div className={styles.warningBanner}>
            <FaExclamationTriangle className={styles.bannerIconWarn} />
            <div>
              <h3>Seu plano vence em {statusData.diasRestantes} dia(s)</h3>
              <p>
                Data de vencimento:{" "}
                <strong>{formatarDataBR(detalhes?.expiraEm)}</strong>. Ao
                encerrar o período, será necessário renovar para manter os
                benefícios Premium.
              </p>
            </div>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.planInfo}>
            <div className={styles.planHeader}>
              <div className={styles.planBadge}>
                <FaStar /> {detalhes ? tipoLabel : "Plano Premium"}
              </div>
              {isAtiva && <span className={styles.statusActive}>Ativo</span>}
              {isExpirada && (
                <span className={styles.statusExpired}>Expirado</span>
              )}
              {isCancelada && (
                <span className={styles.statusCanceled}>Cancelado</span>
              )}
            </div>

            <div className={styles.planDetails}>
              <p>
                <strong>Plano atual da conta:</strong>{" "}
                {statusData.plano === "premium" ? "Premium (PRO)" : "Gratuito"}
              </p>
              {detalhes && (
                <>
                  <p>
                    <strong>Ciclo:</strong> {periodoLabel} (
                    {detalhes.tipo === "anual" ? "Anual" : "Mensal"})
                  </p>
                  <p>
                    <strong>Início:</strong>{" "}
                    {formatarDataBR(detalhes.inicioEm)}
                  </p>
                  <p>
                    <strong>
                      {isExpirada ? "Encerrou em:" : "Válido até:"}
                    </strong>{" "}
                    {formatarDataBR(detalhes.expiraEm)}
                    {isAtiva && statusData.diasRestantes > 0 && (
                      <span className={styles.daysBadge}>
                        {statusData.diasRestantes} dia(s) restante(s)
                      </span>
                    )}
                  </p>
                  {isCancelada && detalhes.canceladoEm && (
                    <p>
                      <strong>Cancelado em:</strong>{" "}
                      {formatarDataBR(detalhes.canceladoEm)}
                    </p>
                  )}
                  {detalhes.ultimoPagamento && (
                    <>
                      <p>
                        <strong>Último pagamento:</strong>{" "}
                        {formatarMoedaBRL(detalhes.ultimoPagamento.valor)} em{" "}
                        {formatarDataBR(detalhes.ultimoPagamento.criadoEm)}
                      </p>
                      <p>
                        <strong>Método de Pagamento:</strong>{" "}
                        {formatarMetodoPagamento(
                          detalhes.ultimoPagamento.metodoPagamento
                        )}
                      </p>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          <div className={styles.benefitsBox}>
            <h3>
              {isAtiva
                ? "Benefícios Ativos:"
                : "Benefícios ao Renovar o Premium:"}
            </h3>
            <ul>
              <li>Selo Dourado (Profissional PRO)</li>
              <li>Prioridade no topo dos resultados de busca</li>
              <li>Dashboard exclusivo com métricas e insights</li>
              <li>Portfólio ampliado com Fotos e Vídeos</li>
              <li>Suporte prioritário via WhatsApp</li>
            </ul>
          </div>

          <div className={styles.actionsBox}>
            {!isAtiva && (
              <div className={styles.renewGrid}>
                <button
                  className={styles.renewMensalBtn}
                  onClick={() => handleRenovar("mensal")}
                  disabled={processingAction !== null}
                >
                  <FaSyncAlt />{" "}
                  {processingAction === "renovar-mensal"
                    ? "Redirecionando..."
                    : "Renovar Mensal (R$ 29,90/mês)"}
                </button>
                <button
                  className={styles.renewAnualBtn}
                  onClick={() => handleRenovar("anual")}
                  disabled={processingAction !== null}
                >
                  <FaRocket />{" "}
                  {processingAction === "renovar-anual"
                    ? "Redirecionando..."
                    : "Renovar Anual (R$ 269,90/ano)"}
                </button>
              </div>
            )}

            <button
              className={styles.portalBtn}
              onClick={() => router.push("/historico-pagamentos")}
            >
              <FaHistory /> Ver Histórico de Pagamentos
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsappBtn}
            >
              <FaWhatsapp size={18} /> Falar com o Suporte no WhatsApp
            </a>

            {isAtiva && (
              <button
                className={styles.cancelBtn}
                onClick={() => setShowCancelModal(true)}
                disabled={processingAction !== null}
              >
                <FaExclamationCircle /> Cancelar Assinatura
              </button>
            )}
          </div>
        </div>
      </main>

      {showCancelModal && (
        <div
          className={styles.modalOverlay}
          onClick={() => setShowCancelModal(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Cancelar Assinatura Premium?</h3>
            <p>
              Ao confirmar o cancelamento, sua conta voltará imediatamente para
              o <strong>Plano Gratuito</strong> e você perderá o acesso ao
              Dashboard, selo Ouro e prioridade nas buscas. Você poderá renovar
              quando quiser.
            </p>
            <div className={styles.modalActions}>
              <button
                className={styles.modalKeepBtn}
                onClick={() => setShowCancelModal(false)}
                disabled={processingAction === "cancelar"}
              >
                Manter Premium
              </button>
              <button
                className={styles.modalConfirmCancelBtn}
                onClick={handleConfirmCancel}
                disabled={processingAction === "cancelar"}
              >
                {processingAction === "cancelar"
                  ? "Cancelando..."
                  : "Sim, Cancelar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
