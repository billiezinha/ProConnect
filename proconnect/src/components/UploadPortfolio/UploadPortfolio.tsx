"use client";
import { useState, useEffect, ChangeEvent } from "react";
import {
  uploadFotoPortfolio,
  getPortfolioByServico,
} from "@/service/portfolioService";
import {
  PORTFOLIO_ACCEPT,
  isVideoFile,
  validatePortfolioFile,
} from "@/utils/media";
import toast from "react-hot-toast";
import styles from "./UploadPortfolio.module.css";
import { FaCloudUploadAlt, FaSpinner, FaVideo, FaImage } from "react-icons/fa";

interface UploadPortfolioProps {
  servicoId: number;
  onUploadSuccess: () => void;
  isPremium?: boolean;
}

export default function UploadPortfolio({
  servicoId,
  onUploadSuccess,
  isPremium = false,
}: UploadPortfolioProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isVideo, setIsVideo] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      const erroValidacao = validatePortfolioFile(selectedFile);
      if (erroValidacao) {
        toast.error(erroValidacao);
        e.target.value = "";
        return;
      }

      if (preview) URL.revokeObjectURL(preview);
      setFile(selectedFile);
      setIsVideo(isVideoFile(selectedFile));
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    try {
      if (!isPremium) {
        const currentItems = await getPortfolioByServico(servicoId);
        if (currentItems.length >= 3) {
          toast.error(
            "Limite do plano Gratuito atingido (3 mídias entre fotos e vídeos). Seja Premium!"
          );
          setLoading(false);
          return;
        }
      }

      const formData = new FormData();
      formData.append("imagem", file);
      formData.append("servicoId", String(servicoId));

      await uploadFotoPortfolio(formData);

      toast.success(
        isVideo
          ? "Vídeo adicionado ao portfólio!"
          : "Foto adicionada ao portfólio!"
      );
      setFile(null);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null);
      setIsVideo(false);
      onUploadSuccess();
    } catch (error: any) {
      console.error("Erro no upload:", error);
      toast.error(
        error?.message || "Erro ao enviar a mídia. Tente novamente."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.uploadContainer}>
      <h4>Adicionar foto ou vídeo ao portfólio</h4>
      {!isPremium ? (
        <p style={{ fontSize: "0.85rem", color: "#8B2CF5", marginBottom: "1rem" }}>
          Plano Gratuito: Limite de 3 mídias (fotos ou vídeos). Vídeos até 50MB.
        </p>
      ) : (
        <p style={{ fontSize: "0.85rem", color: "#10b981", marginBottom: "1rem" }}>
          Plano Pro: Envie fotos (até 10MB) e vídeos (até 50MB) para destacar seu trabalho.
        </p>
      )}

      <div className={styles.dropzone}>
        <input
          type="file"
          accept={PORTFOLIO_ACCEPT}
          onChange={handleFileChange}
          id={`upload-${servicoId}`}
          className={styles.fileInput}
        />
        <label htmlFor={`upload-${servicoId}`} className={styles.label}>
          <FaCloudUploadAlt size={30} />
          <span>Clique para escolher uma imagem ou vídeo (MP4, WEBM, MOV)</span>
        </label>
      </div>

      {preview && (
        <div className={styles.previewArea}>
          <div className={styles.mediaTypeTag}>
            {isVideo ? (
              <>
                <FaVideo /> Prévia do vídeo ({(file!.size / (1024 * 1024)).toFixed(1)} MB)
              </>
            ) : (
              <>
                <FaImage /> Prévia da foto
              </>
            )}
          </div>
          {isVideo ? (
            <video
              src={preview}
              controls
              muted
              playsInline
              className={styles.previewVideo}
            />
          ) : (
            <img src={preview} alt="Preview" className={styles.previewImage} />
          )}
          <button
            type="button"
            onClick={handleUpload}
            disabled={loading}
            className={styles.btnUpload}
          >
            {loading ? (
              <>
                <FaSpinner className={styles.spinner} /> Enviando...
              </>
            ) : isVideo ? (
              "Salvar Vídeo no Portfólio"
            ) : (
              "Salvar Foto no Portfólio"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
