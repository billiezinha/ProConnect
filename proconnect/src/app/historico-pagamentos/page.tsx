"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FaArrowLeft,
  FaFileInvoiceDollar,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaUndo,
} from "react-icons/fa";
import styles from "./page.module.css";
import { getMe } from "@/service/userService";
import { getHistoricoPagamentos, Pagamento } from "@/service/pagamentoService";
import { formatarMetodoPagamento } from "@/service/assinaturaService";
import { LoadingProfile } from "@/components/loading/Loading";

export default function HistoricoPagamentosPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        await getMe();
        const resp = await getHistoricoPagamentos();
        setPagamentos(resp.pagamentos || []);
      } catch (err: any) {
        setErrorMsg(err?.message || "Erro desconhecido");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [router]);

  if (loading) return <LoadingProfile />;

  const renderStatus = (status: string) => {
    switch (status?.toLowerCase()) {
      case "aprovado":
      case "approved":
        return (
          <span
            className={styles.statusBadge}
            style={{
              color: "#4CAF50",
              backgroundColor: "rgba(76, 175, 80, 0.12)",
            }}
          >
            <FaCheckCircle /> Aprovado
          </span>
        );
      case "recusado":
      case "rejected":
        return (
          <span
            className={styles.statusBadge}
            style={{
              color: "#F44336",
              backgroundColor: "rgba(244, 67, 54, 0.12)",
            }}
          >
            <FaTimesCircle /> Recusado
          </span>
        );
      case "reembolsado":
      case "refunded":
        return (
          <span
            className={styles.statusBadge}
            style={{
              color: "#60a5fa",
              backgroundColor: "rgba(96, 165, 250, 0.12)",
            }}
          >
            <FaUndo /> Reembolsado
          </span>
        );
      case "pendente":
      case "pending":
      case "in_process":
        return (
          <span
            className={styles.statusBadge}
            style={{
              color: "#FFC107",
              backgroundColor: "rgba(255, 193, 7, 0.12)",
            }}
          >
            <FaClock /> Pendente
          </span>
        );
      default:
        return (
          <span
            className={styles.statusBadge}
            style={{
              color: "#9e9e9e",
              backgroundColor: "rgba(158, 158, 158, 0.12)",
            }}
          >
            <FaClock /> {status || "Desconhecido"}
          </span>
        );
    }
  };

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
          <FaFileInvoiceDollar /> Histórico de Pagamentos
        </h1>
      </header>

      <main className={styles.content}>
        <div className={styles.card}>
          {errorMsg ? (
            <div style={{ color: "#ff6b6b", padding: 20 }}>
              Erro ao carregar pagamentos: {errorMsg}
            </div>
          ) : pagamentos.length > 0 ? (
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Plano / Descrição</th>
                    <th>Método</th>
                    <th>Valor</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pagamentos.map((pag) => (
                    <tr key={pag.id}>
                      <td>
                        {new Date(pag.criadoEm).toLocaleDateString("pt-BR")}
                      </td>
                      <td>
                        {pag.assinatura
                          ? pag.assinatura.descricao
                          : "Plano ProConnect Premium"}
                      </td>
                      <td>{formatarMetodoPagamento(pag.metodoPagamento)}</td>
                      <td>
                        {new Intl.NumberFormat("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        }).format(pag.valor || 0)}
                      </td>
                      <td>{renderStatus(pag.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={styles.emptyText}>
              Você ainda não possui pagamentos registrados.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
