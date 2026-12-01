"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../plano.module.css";
import { FaCheckCircle, FaRocket, FaCreditCard } from "react-icons/fa";
import confetti from "canvas-confetti";
import {
  getMinhaAssinatura,
  formatarDataBR,
  StatusAssinaturaResponse,
} from "@/service/assinaturaService";

export default function SucessoPage() {
  const router = useRouter();
  const [statusData, setStatusData] = useState<StatusAssinaturaResponse | null>(
    null
  );
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#ffc107", "#4CAF50", "#8B2CF5"],
    });

    let active = true;
    async function confirmarAtivacao() {
      // Faz até 3 verificações breves caso o webhook do Mercado Pago ainda esteja finalizando
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        try {
          const data = await getMinhaAssinatura();
          if (!active) return;
          setStatusData(data);
          if (data.plano === "premium" && data.assinatura) {
            break;
          }
        } catch {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      if (active) setChecking(false);
    }

    confirmarAtivacao();
    return () => {
      active = false;
    };
  }, []);

  const assinatura = statusData?.assinatura;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <FaCheckCircle className={styles.iconSuccess} />
        <h1>🎉 Parabéns!</h1>
        <p>Seu pagamento foi confirmado com sucesso.</p>

        {assinatura ? (
          <p className={styles.subtitle}>
            Seu <strong>Plano {assinatura.tipo === "anual" ? "Anual" : "Mensal"}</strong> está ativo até{" "}
            <strong>{formatarDataBR(assinatura.expiraEm)}</strong>.
          </p>
        ) : (
          <p className={styles.subtitle}>
            {checking
              ? "Confirmando ativação do seu plano Premium..."
              : "Seu plano Premium está sendo liberado e ficará disponível em instantes."}
          </p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "16px" }}>
          <button
            className={styles.btnAction}
            onClick={() => router.push("/dashboard")}
          >
            <FaRocket /> Ir para o Dashboard
          </button>
          <button
            className={styles.btnActionNeutral}
            onClick={() => router.push("/gerenciar-assinatura")}
          >
            <FaCreditCard /> Ver Detalhes da Assinatura
          </button>
        </div>
      </div>
    </div>
  );
}
