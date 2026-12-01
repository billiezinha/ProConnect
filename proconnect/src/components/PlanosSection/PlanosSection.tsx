"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./PlanosSection.module.css";
import {
  FaCheckCircle,
  FaStar,
  FaRocket,
  FaTimes,
  FaShieldAlt,
  FaExclamationTriangle,
  FaWhatsapp,
  FaSyncAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";

import {
  criarAssinatura,
  getMinhaAssinatura,
  formatarDataBR,
  StatusAssinaturaResponse,
} from "@/service/assinaturaService";
import { getSupportWhatsAppUrl } from "@/config/support";

export default function PlanosSection() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<
    "free" | "pro_mensal" | "pro_anual"
  >("free");
  const [assinaturaInfo, setAssinaturaInfo] =
    useState<StatusAssinaturaResponse | null>(null);

  useEffect(() => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return;

    getMinhaAssinatura()
      .then((info) => {
        setAssinaturaInfo(info);
        if (info.assinatura?.tipo === "anual") {
          setSelectedPlan("pro_anual");
        } else if (info.assinatura?.tipo === "mensal") {
          setSelectedPlan("pro_mensal");
        }
      })
      .catch(() => {});
  }, []);

  const isAtivoMensal =
    assinaturaInfo?.statusAssinatura === "ativa" &&
    assinaturaInfo.assinatura?.tipo === "mensal";
  const isAtivoAnual =
    assinaturaInfo?.statusAssinatura === "ativa" &&
    assinaturaInfo.assinatura?.tipo === "anual";
  const isExpirado = assinaturaInfo?.statusAssinatura === "expirada";

  const handleCheckout = async (plan: "free" | "pro_mensal" | "pro_anual") => {
    if (plan === "free") {
      if (assinaturaInfo?.statusAssinatura === "ativa") {
        router.push("/gerenciar-assinatura");
        return;
      }
      toast.success("Você já está no Plano Gratuito!");
      router.push("/perfil");
      return;
    }

    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      toast.error("Faça login para assinar o Plano Pro!");
      router.push("/login");
      return;
    }

    if (assinaturaInfo?.statusAssinatura === "ativa") {
      toast("Você já possui uma assinatura ativa. Gerencie seu plano aqui.");
      router.push("/gerenciar-assinatura");
      return;
    }

    setLoading(true);

    try {
      const tipo = plan === "pro_anual" ? "anual" : "mensal";
      const response = await criarAssinatura(tipo);

      if (response && response.url) {
        toast.success("Redirecionando para o Pagamento Seguro...");
        window.location.href = response.url;
      } else {
        throw new Error("URL de pagamento não retornada.");
      }
    } catch (error: any) {
      const msg = error?.message || "Erro ao iniciar o pagamento. Tente novamente.";
      if (msg.includes("profissionais") || msg.includes("serviço")) {
        toast.error(
          "Você precisa anunciar um serviço antes de assinar o plano PRO."
        );
        setTimeout(() => router.push("/cadastro-servico"), 2500);
      } else if (msg.includes("ativa")) {
        toast.error("Ops! Você já possui um plano ativo no momento.");
        setTimeout(() => router.push("/gerenciar-assinatura"), 1800);
      } else {
        toast.error(msg);
      }
      setLoading(false);
    }
  };

  return (
    <section id="planos" className={styles.wrapper}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <FaStar className={styles.starIcon} /> NOVIDADE
          </div>
          <h1 className={styles.title}>
            Eleve o seu perfil ao nível{" "}
            <span className={styles.highlight}>Pro</span>
          </h1>
          <p className={styles.subtitle}>
            Destaque-se na plataforma, ganhe mais clientes e tenha acesso a
            recursos exclusivos.
          </p>
        </div>

        {isExpirado && (
          <div
            className={styles.warningBox}
            style={{
              background: "rgba(244, 67, 54, 0.14)",
              borderColor: "rgba(244, 67, 54, 0.55)",
              color: "#fecaca",
            }}
          >
            <FaSyncAlt size={18} />
            <span>
              <strong>Seu plano anterior encerrou</strong> em{" "}
              {formatarDataBR(assinaturaInfo?.ultimaAssinatura?.expiraEm)}.
              Escolha o plano Mensal ou Anual abaixo para renovar seu acesso
              Premium!
            </span>
          </div>
        )}

        <div className={styles.warningBox}>
          <FaExclamationTriangle size={20} />
          <span>
            <strong>Importante:</strong> Você deve ter um serviço anunciado na
            plataforma para conseguir assinar o Premium.
          </span>
        </div>

        <div className={styles.cardsContainer}>
          {/* PLANO GRATUITO */}
          <div
            className={`${styles.card} ${
              selectedPlan === "free" ? styles.cardActive : ""
            }`}
            onClick={() => setSelectedPlan("free")}
          >
            <div className={styles.cardHeader}>
              <h3>Plano Essencial</h3>
              <div className={styles.price}>
                <span className={styles.currency}>R$</span>
                <span className={styles.amount}>0</span>
                <span className={styles.period}>/mês</span>
              </div>
              <p className={styles.planDesc}>
                Ideal para quem está começando.
              </p>
            </div>
            <ul className={styles.featuresList}>
              <li>
                <FaCheckCircle className={styles.checkIcon} /> Listagem padrão
                de serviços
              </li>
              <li>
                <FaCheckCircle className={styles.checkIcon} /> Chat com clientes
              </li>
              <li>
                <FaCheckCircle className={styles.checkIcon} /> Avaliações
                básicas
              </li>
              <li>
                <FaCheckCircle className={styles.checkIcon} /> Portfólio com até
                3 fotos ou vídeos
              </li>
              <li className={styles.disabled}>
                <FaTimes className={styles.timesIcon} /> Sem selo de verificação
                Pro
              </li>
              <li className={styles.disabled}>
                <FaTimes className={styles.timesIcon} /> Prioridade nas buscas
              </li>
            </ul>
            <button
              className={styles.actionBtnOutline}
              onClick={(e) => {
                e.stopPropagation();
                handleCheckout("free");
              }}
            >
              {assinaturaInfo?.statusAssinatura === "ativa"
                ? "Ver Assinatura Ativa"
                : "Plano Atual"}
            </button>
          </div>

          {/* PLANO PRO MENSAL */}
          <div
            className={`${styles.card} ${styles.cardPro} ${
              selectedPlan === "pro_mensal" ? styles.cardProActive : ""
            }`}
            onClick={() => setSelectedPlan("pro_mensal")}
          >
            <div className={styles.popularBadge}>
              {isAtivoMensal ? "Seu Plano Ativo" : "Mensal"}
            </div>
            <div className={styles.cardHeader}>
              <h3 className={styles.proTitle}>
                <FaRocket /> ProConnect Mensal
              </h3>
              <div className={styles.price}>
                <span className={styles.currency}>R$</span>
                <span className={styles.amount}>29</span>
                <span className={styles.cents}>,90</span>
                <span className={styles.period}>/mês</span>
              </div>
              <p className={styles.planDesc}>
                Acesso completo por 1 mês. Ao encerrar, renove quando quiser.
              </p>
            </div>
            <ul className={styles.featuresList}>
              <li>
                <FaCheckCircle className={styles.checkIconPro} /> Destaque Ouro
                nas buscas
              </li>
              <li>
                <FaCheckCircle className={styles.checkIconPro} /> Selo exclusivo
                de Profissional Pro
              </li>
              <li>
                <FaCheckCircle className={styles.checkIconPro} /> Suporte
                Prioritário via WhatsApp
              </li>
              <li>
                <FaCheckCircle className={styles.checkIconPro} /> Dashboard com
                métricas e insights
              </li>
              <li>
                <FaCheckCircle className={styles.checkIconPro} /> Portfólio
                Ilimitado (Fotos/Vídeos)
              </li>
            </ul>
            <button
              className={styles.actionBtnPro}
              onClick={(e) => {
                e.stopPropagation();
                handleCheckout("pro_mensal");
              }}
              disabled={loading}
            >
              {loading
                ? "Aguarde..."
                : isAtivoMensal
                ? "Gerenciar Assinatura"
                : isExpirado
                ? "Renovar Plano Mensal"
                : "Assinar Plano Mensal"}
            </button>
          </div>

          {/* PLANO PRO ANUAL */}
          <div
            className={`${styles.card} ${styles.cardPro} ${
              selectedPlan === "pro_anual" ? styles.cardProActive : ""
            }`}
            onClick={() => setSelectedPlan("pro_anual")}
            style={{
              transform: selectedPlan === "pro_anual" ? "scale(1.05)" : "scale(1)",
              background: "linear-gradient(135deg, #2a0845 0%, #6441A5 100%)",
            }}
          >
            <div
              className={styles.popularBadge}
              style={{ background: "#ffc107", color: "#000" }}
            >
              {isAtivoAnual ? "Seu Plano Ativo" : "Mais Vantajoso"}
            </div>
            <div className={styles.cardHeader}>
              <h3 className={styles.proTitle} style={{ color: "#ffc107" }}>
                <FaStar /> ProConnect Anual
              </h3>
              <div className={styles.price}>
                <span className={styles.currency}>R$</span>
                <span className={styles.amount}>269</span>
                <span className={styles.cents}>,90</span>
                <span className={styles.period}>/ano</span>
              </div>
              <p className={styles.planDesc}>
                Acesso completo por 12 meses! Economize e domine o topo das
                buscas.
              </p>
            </div>
            <ul className={styles.featuresList}>
              <li>
                <FaCheckCircle
                  className={styles.checkIconPro}
                  style={{ color: "#ffc107" }}
                />{" "}
                Destaque Ouro nas buscas
              </li>
              <li>
                <FaCheckCircle
                  className={styles.checkIconPro}
                  style={{ color: "#ffc107" }}
                />{" "}
                Selo exclusivo de Profissional Pro
              </li>
              <li>
                <FaCheckCircle
                  className={styles.checkIconPro}
                  style={{ color: "#ffc107" }}
                />{" "}
                Suporte Prioritário via WhatsApp
              </li>
              <li>
                <FaCheckCircle
                  className={styles.checkIconPro}
                  style={{ color: "#ffc107" }}
                />{" "}
                Dashboard com métricas e insights
              </li>
              <li>
                <FaCheckCircle
                  className={styles.checkIconPro}
                  style={{ color: "#ffc107" }}
                />{" "}
                Portfólio Ilimitado (Fotos/Vídeos)
              </li>
            </ul>
            <button
              className={styles.actionBtnPro}
              onClick={(e) => {
                e.stopPropagation();
                handleCheckout("pro_anual");
              }}
              style={{ background: "#ffc107", color: "#000" }}
              disabled={loading}
            >
              {loading
                ? "Aguarde..."
                : isAtivoAnual
                ? "Gerenciar Assinatura"
                : isExpirado
                ? "Renovar Plano Anual"
                : "Assinar Plano Anual"}
            </button>
          </div>
        </div>

        <div className={styles.footerInfo}>
          <p>
            <FaShieldAlt /> Pagamento 100% seguro via Mercado Pago. Sem
            surpresas: quando o período encerrar, você decide se deseja renovar.
          </p>
          <p style={{ marginTop: "10px" }}>
            <a
              href={getSupportWhatsAppUrl(
                "Olá! Tenho uma dúvida sobre os planos do ProConnect."
              )}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#25D366",
                textDecoration: "none",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <FaWhatsapp size={18} /> Dúvidas sobre os planos? Fale com nosso
              suporte no WhatsApp
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
