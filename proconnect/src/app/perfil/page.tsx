"use client";
import { useState, useEffect, useRef, ChangeEvent, Suspense } from "react";
import { useRouter } from "next/navigation";
import { getMe, uploadFotoPerfil, updateMe, deleteAccount } from "@/service/userService";
import { getMinhaAssinatura, formatarDataBR, StatusAssinaturaResponse } from "@/service/assinaturaService";
import { getSupportWhatsAppUrl } from "@/config/support";
import type { User } from "@/interfaces/UserProps";
import styles from "./page.module.css";
import { useSearchParams } from "next/navigation";
import { 
  FaUserCircle, FaPhone, FaMapMarkerAlt, 
  FaEdit, FaSignOutAlt, FaBriefcase, FaPlusCircle, FaCamera, FaCheckCircle, FaTimesCircle, FaStar,
  FaTrash, FaHistory, FaCreditCard, FaExclamationTriangle, FaSyncAlt, FaWhatsapp
} from "react-icons/fa";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import { LoadingProfile } from "@/components/loading/Loading";

export default function PerfilPage() {
  return (
    <Suspense fallback={<LoadingProfile />}>
      <PerfilPageContent />
    </Suspense>
  );
}

function PerfilPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [assinaturaInfo, setAssinaturaInfo] = useState<StatusAssinaturaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [editNome, setEditNome] = useState("");
  const [editTelefone, setEditTelefone] = useState("");
  const [editCidade, setEditCidade] = useState("");
  const [editEstado, setEditEstado] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const carregarUtilizador = async () => {
    try {
      const [userData, statusAssinatura] = await Promise.all([
        getMe(),
        getMinhaAssinatura().catch(() => null),
      ]);

      // Sincroniza o plano com a resposta real da assinatura (se expirou, volta para free)
      if (statusAssinatura) {
        userData.plano = statusAssinatura.plano;
      }

      setUser(userData);
      setAssinaturaInfo(statusAssinatura);
      setEditNome(userData.nome || "");
      setEditTelefone(userData.telefone || "");
      setEditCidade(userData.cidade || "");
      // Força o estado a ficar em maiúsculas ao carregar os dados
      setEditEstado(userData.estado?.toUpperCase() || "");
    } catch {
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    carregarUtilizador(); 
    if (searchParams.get('sucesso_plano') === 'true') {
      setTimeout(() => {
        toast.success("Parabéns! Você agora é um profissional PRO Ouro! 🌟", { duration: 5000 });
        router.replace("/perfil"); // limpa a URL
      }, 500);
    }
  }, [searchParams, router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    Cookies.remove("token");
    router.replace("/login");
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("imagem", file);

    setUploading(true);
    const toastId = toast.loading("A atualizar foto...");

    try {
      await uploadFotoPerfil(formData);
      toast.success("Foto de perfil atualizada!", { id: toastId });
      await carregarUtilizador(); 
    } catch (error) {
      toast.error("Erro ao fazer upload da imagem.", { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    try {
      await updateMe(user.id, { 
        nome: editNome, 
        telefone: editTelefone,
        cidade: editCidade,
        estado: editEstado.toUpperCase() 
      });
      toast.success("Perfil atualizado!");
      setIsEditModalOpen(false);
      await carregarUtilizador();
    } catch {
      toast.error("Erro ao atualizar.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteAccount();
      toast.success("Conta excluída com sucesso.");
      handleLogout();
    } catch {
      toast.error("Erro ao excluir conta. Tente novamente.");
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  const handleToggleDisponibilidade = async () => {
    if (!user) return;
    const novoStatus = !user.disponivel;
    setUser({ ...user, disponivel: novoStatus });

    try {
      await updateMe(user.id, { disponivel: novoStatus });
      toast.success(novoStatus ? "Selo ativado! Está disponível." : "Selo desativado. Está offline.");
    } catch (error) {
      setUser({ ...user, disponivel: !novoStatus });
      toast.error("Erro ao alterar disponibilidade.");
    }
  };

  if (loading) return <LoadingProfile />;

  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        <aside className={styles.sidebar}>
          <div className={styles.userCore}>
            <div className={styles.avatarContainer}>
              {user?.imagem ? (
                <img src={user.imagem} alt="Perfil" className={styles.avatarImg} />
              ) : (
                <FaUserCircle className={styles.avatarPlaceholder} />
              )}
              {user?.plano === "premium" && (
                <div title="Profissional Ouro" style={{ position: 'absolute', bottom: 5, right: 10, background: '#ffc107', borderRadius: '50%', padding: '4px', display: 'flex', boxShadow: '0 2px 10px rgba(0,0,0,0.3)', border: '2px solid #fff' }}>
                  <FaStar size={16} color="#000" />
                </div>
              )}
              <div className={styles.avatarOverlay}>
                <button 
                  className={styles.avatarBtn} 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <FaCamera />
                </button>
              </div>
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              style={{ display: 'none' }} 
              accept="image/*" 
            />

            <h2>
              {user?.nome}
              {user?.plano === "premium" && (
                <span style={{ marginLeft: 8, color: '#ffc107', fontSize: '1rem' }} title="Premium Ativo">
                  <FaStar />
                </span>
              )}
            </h2>
            <p className={styles.userEmail}>{user?.email} - Plano: {user?.plano || 'Gratuito'}</p>

            <div className={styles.statusSection}>
               <button 
                 onClick={handleToggleDisponibilidade} 
                 className={`${styles.statusToggle} ${user?.disponivel ? styles.online : styles.offline}`}
               >
                 {user?.disponivel ? <FaCheckCircle /> : <FaTimesCircle />}
                 {user?.disponivel ? "Disponível" : "Indisponível"}
               </button>
            </div>
          </div>

          <button onClick={handleLogout} className={styles.logoutBtn}>
            <FaSignOutAlt /> Sair da Conta
          </button>
        </aside>

        <main className={styles.content}>
          {/* ALERTA DE PLANO EXPIRADO — PEDE RENOVAÇÃO */}
          {assinaturaInfo?.statusAssinatura === "expirada" && (
            <section
              className={styles.card}
              style={{
                marginBottom: "20px",
                border: "1px solid rgba(244, 67, 54, 0.5)",
                background: "rgba(244, 67, 54, 0.08)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  flexWrap: "wrap",
                  padding: "18px 20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flex: 1 }}>
                  <FaExclamationTriangle size={22} color="#ff6b6b" style={{ marginTop: "2px", flexShrink: 0 }} />
                  <div>
                    <h3 style={{ margin: "0 0 4px 0", color: "#ff6b6b", fontSize: "1.05rem" }}>
                      Seu Plano Premium ({assinaturaInfo.ultimaAssinatura?.tipo === "anual" ? "Anual" : "Mensal"}) encerrou!
                    </h3>
                    <p style={{ margin: 0, color: "#cbd5e1", fontSize: "0.92rem", lineHeight: 1.45 }}>
                      Vencido em{" "}
                      <strong>{formatarDataBR(assinaturaInfo.ultimaAssinatura?.expiraEm)}</strong>.
                      Sua conta retornou ao <strong>Plano Gratuito</strong>. Renove para voltar ao destaque Ouro e acessar o Dashboard.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => router.push("/gerenciar-assinatura")}
                  style={{
                    background: "linear-gradient(135deg, #ffc107, #f59e0b)",
                    color: "#111",
                    border: "none",
                    padding: "11px 18px",
                    borderRadius: "8px",
                    fontWeight: "bold",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    whiteSpace: "nowrap",
                  }}
                >
                  <FaSyncAlt /> Renovar Plano
                </button>
              </div>
            </section>
          )}

          {/* ALERTA DE PLANO PRÓXIMO DO VENCIMENTO */}
          {assinaturaInfo?.statusAssinatura === "ativa" && assinaturaInfo.proximoVencimento && (
            <section
              className={styles.card}
              style={{
                marginBottom: "20px",
                border: "1px solid rgba(255, 193, 7, 0.5)",
                background: "rgba(255, 193, 7, 0.08)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  flexWrap: "wrap",
                  padding: "16px 20px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
                  <FaExclamationTriangle size={20} color="#ffc107" style={{ flexShrink: 0 }} />
                  <p style={{ margin: 0, color: "#e2e8f0", fontSize: "0.92rem" }}>
                    Seu <strong>Plano {assinaturaInfo.assinatura?.tipo === "anual" ? "Anual" : "Mensal"}</strong> vence em{" "}
                    <strong>{assinaturaInfo.diasRestantes} dia(s)</strong> (
                    {formatarDataBR(assinaturaInfo.assinatura?.expiraEm)}).
                  </p>
                </div>
                <button
                  onClick={() => router.push("/gerenciar-assinatura")}
                  style={{
                    background: "#8b2cf5",
                    color: "#fff",
                    border: "none",
                    padding: "9px 14px",
                    borderRadius: "8px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Ver Assinatura
                </button>
              </div>
            </section>
          )}

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3><FaUserCircle /> Dados Pessoais</h3>
              <button onClick={() => setIsEditModalOpen(true)} className={styles.editBtn}>
                <FaEdit /> Editar Perfil
              </button>
            </div>
            <div className={styles.infoGrid}>
              <div className={styles.infoBox}>
                <label><FaPhone /> Telefone</label>
                <span>{user?.telefone || "Não cadastrado"}</span>
              </div>
              <div className={styles.infoBox}>
                <label><FaMapMarkerAlt /> Localização</label>
                <span>{user?.cidade || "Cidade"}, {user?.estado || "UF"}</span>
              </div>
            </div>
          </section>

          <div className={styles.quickActions}>
            <div onClick={() => router.push("/meus-servicos")} className={styles.actionCard}>
              <FaBriefcase /><h4>Meus Serviços</h4>
            </div>
            <div onClick={() => router.push("/cadastro-servico")} className={styles.actionCard}>
              <FaPlusCircle /><h4>Novo Serviço</h4>
            </div>
            {user?.plano === "premium" ? (
              <div onClick={() => router.push("/dashboard")} className={`${styles.actionCard} ${styles.actionCardPro}`}>
                <FaStar style={{ color: '#ffc107' }} /><h4>Meu Dashboard</h4>
              </div>
            ) : (
              <div onClick={() => router.push("/planos")} className={`${styles.actionCard} ${styles.actionCardPro}`}>
                <FaStar style={{ color: '#ffc107' }} /><h4>Plano Pro</h4>
              </div>
            )}
            
            <div onClick={() => router.push("/historico-pagamentos")} className={styles.actionCard}>
              <FaHistory /><h4>Histórico de Pagamentos</h4>
            </div>
            {(user?.plano === "premium" || assinaturaInfo?.ultimaAssinatura) && (
              <div onClick={() => router.push("/gerenciar-assinatura")} className={styles.actionCard}>
                <FaCreditCard />
                <h4>
                  {assinaturaInfo?.statusAssinatura === "expirada"
                    ? "Renovar Assinatura"
                    : "Gerenciar Assinatura"}
                </h4>
              </div>
            )}
            <a
              href={getSupportWhatsAppUrl(
                `Olá! Sou ${user?.nome || "usuário"} (${user?.email || ""}) e preciso de suporte no ProConnect${user?.plano === "premium" ? " (Cliente PRO)" : ""}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.actionCard}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <FaWhatsapp style={{ color: "#25D366" }} />
              <h4>Suporte WhatsApp</h4>
            </a>
          </div>

          <section className={styles.card} style={{ marginTop: '20px', border: '1px solid rgba(244, 67, 54, 0.3)' }}>
            <div className={styles.cardHeader}>
              <h3 style={{ color: '#F44336' }}><FaTrash /> Área de Risco</h3>
            </div>
            <div style={{ padding: '20px' }}>
              <p style={{ color: '#aaa', marginBottom: '15px' }}>
                A exclusão da sua conta apagará permanentemente todos os seus dados, serviços e avaliações. Esta ação não pode ser desfeita.
              </p>
              <button 
                onClick={() => setIsDeleteModalOpen(true)} 
                style={{ backgroundColor: 'rgba(244, 67, 54, 0.1)', color: '#F44336', border: '1px solid #F44336', padding: '10px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Excluir Minha Conta
              </button>
            </div>
          </section>
        </main>
      </div>

      {isEditModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsEditModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>Editar Perfil</h3>
            
            <form className={styles.form} onSubmit={handleSaveProfile}>
              <div className={styles.formGroup}>
                <label htmlFor="nome">Nome Completo</label>
                <input id="nome" value={editNome} onChange={(e) => setEditNome(e.target.value)} required />
              </div>
              
              <div className={styles.formGroup}>
                <label htmlFor="telefone">Telefone</label>
                <input id="telefone" value={editTelefone} onChange={(e) => setEditTelefone(e.target.value)} required />
              </div>
              
<div className={styles.formRow}>
                {/* Cidade ocupa todo o espaço livre */}
                <div className={styles.formGroup} style={{ flex: 1 }}>
                  <label htmlFor="cidade">Cidade</label>
                  <input id="cidade" value={editCidade} onChange={(e) => setEditCidade(e.target.value)} required />
                </div>
                
                {/* UF com tamanho fixo e texto centralizado */}
                <div className={styles.formGroup} style={{ width: "90px" }}>
                  <label htmlFor="uf">UF</label>
                  <input 
                    id="uf" 
                    value={editEstado} 
                    onChange={(e) => setEditEstado(e.target.value.toUpperCase())} 
                    maxLength={2} 
                    required 
                    style={{ textAlign: "center" }} /* Centraliza as 2 letrinhas */
                  />
                </div>
              </div>
              
              <div className={styles.modalActions}>
                <button type="button" onClick={() => setIsEditModalOpen(false)} className={styles.cancelBtn}>
                  Cancelar
                </button>
                <button type="submit" className={styles.saveBtn} disabled={isSaving}>
                  {isSaving ? "A guardar..." : "Salvar Alterações"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsDeleteModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle} style={{ color: '#F44336' }}>Excluir Conta Permanentemente</h3>
            <p style={{ color: '#ccc', marginBottom: '20px', textAlign: 'center', lineHeight: '1.5' }}>
              Tem certeza que deseja excluir sua conta? Todos os seus serviços, clientes e histórico serão perdidos. <br/><br/><b>Esta ação é irreversível.</b>
            </p>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsDeleteModalOpen(false)} className={styles.cancelBtn} disabled={isDeleting}>
                Cancelar
              </button>
              <button onClick={handleDeleteAccount} style={{ backgroundColor: '#F44336', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }} disabled={isDeleting}>
                {isDeleting ? "Excluindo..." : "Sim, Quero Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}