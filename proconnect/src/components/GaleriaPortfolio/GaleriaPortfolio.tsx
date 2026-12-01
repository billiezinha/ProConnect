"use client";
import { useState, useEffect } from "react";
import {
  getPortfolioByServico,
  deleteFotoPortfolio,
  PortfolioFoto,
} from "@/service/portfolioService";
import { isVideoPortfolioItem } from "@/utils/media";
import styles from "./GaleriaPortfolio.module.css";
import { FaTrash, FaTimes, FaPlay, FaVideo } from "react-icons/fa";
import toast from "react-hot-toast";

interface GaleriaPortfolioProps {
  servicoId: number;
  isOwner?: boolean;
}

export default function GaleriaPortfolio({
  servicoId,
  isOwner,
}: GaleriaPortfolioProps) {
  const [itens, setItens] = useState<PortfolioFoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [midiaAmpliada, setMidiaAmpliada] = useState<PortfolioFoto | null>(
    null
  );

  useEffect(() => {
    carregarMidias();
  }, [servicoId]);

  const carregarMidias = async () => {
    try {
      const data = await getPortfolioByServico(servicoId);
      setItens(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, item: PortfolioFoto) => {
    e.stopPropagation();
    const ehVideo = isVideoPortfolioItem(item);
    if (
      !confirm(
        ehVideo
          ? "Tem certeza que deseja excluir este vídeo?"
          : "Tem certeza que deseja excluir esta foto?"
      )
    ) {
      return;
    }
    try {
      await deleteFotoPortfolio(item.id);
      toast.success(ehVideo ? "Vídeo removido!" : "Foto removida!");
      carregarMidias();
    } catch {
      toast.error("Erro ao remover mídia.");
    }
  };

  if (loading) return <p className={styles.empty}>Carregando galeria...</p>;
  if (itens.length === 0)
    return (
      <p className={styles.empty}>Nenhuma foto ou vídeo adicionado.</p>
    );

  return (
    <>
      <div className={isOwner ? styles.editContainer : styles.grid}>
        {itens.map((item) => {
          const ehVideo = isVideoPortfolioItem(item);

          return (
            <div
              key={item.id}
              className={isOwner ? styles.editCard : styles.imagemWrapper}
              onClick={() => !isOwner && setMidiaAmpliada(item)}
            >
              {ehVideo ? (
                <>
                  <video
                    src={item.url}
                    controls={Boolean(isOwner)}
                    muted={!isOwner}
                    playsInline
                    preload="metadata"
                    className={isOwner ? styles.editVideo : styles.imagem}
                  />
                  {isOwner ? (
                    <span className={styles.videoTag}>
                      <FaVideo size={11} /> Vídeo
                    </span>
                  ) : (
                    <div className={styles.playOverlay}>
                      <FaPlay size={18} />
                    </div>
                  )}
                </>
              ) : (
                <img
                  src={item.url}
                  alt="Trabalho do portfólio"
                  className={isOwner ? styles.editImage : styles.imagem}
                />
              )}

              {isOwner && (
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, item)}
                  className={styles.deleteBtn}
                  title={ehVideo ? "Excluir vídeo" : "Excluir imagem"}
                >
                  <FaTrash />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {midiaAmpliada && (
        <div
          className={styles.lightbox}
          onClick={() => setMidiaAmpliada(null)}
        >
          <button
            className={styles.fecharLightbox}
            aria-label="Fechar"
            onClick={() => setMidiaAmpliada(null)}
          >
            <FaTimes />
          </button>
          {isVideoPortfolioItem(midiaAmpliada) ? (
            <video
              src={midiaAmpliada.url}
              controls
              autoPlay
              playsInline
              className={styles.videoAmpliado}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <img
              src={midiaAmpliada.url}
              alt="Foto ampliada"
              className={styles.imagemAmpliada}
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}
    </>
  );
}
