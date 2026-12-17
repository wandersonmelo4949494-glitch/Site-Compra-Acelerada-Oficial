import { useEffect, useState } from "react";
import { supabase } from "@/config/supabase";

export interface CatalogoAvisos {
  avisoAtivo: boolean;
  avisoTipo: string;
  avisoMensagem: string;
  mostrarUltimaAtualizacao: boolean;
  ultimaAtualizacao: string | null;
}

const ESTADO_INICIAL: CatalogoAvisos = {
  avisoAtivo: false,
  avisoTipo: "NOVIDADE",
  avisoMensagem: "",
  mostrarUltimaAtualizacao: false,
  ultimaAtualizacao: null,
};

/**
 * Lê a configuração global de avisos do catálogo pela view pública
 * `catalogo_avisos_public` (somente os campos de exibição).
 * Se a tabela/view ainda não existir no Supabase, mantém tudo desligado
 * sem quebrar o site. Refaz a consulta a cada 5 minutos (consulta leve).
 */
export const useCatalogoAvisos = (): CatalogoAvisos => {
  const [dados, setDados] = useState<CatalogoAvisos>(ESTADO_INICIAL);

  useEffect(() => {
    let ativo = true;

    const carregar = async () => {
      try {
        const { data, error } = await supabase
          .from("catalogo_avisos_public")
          .select(
            "aviso_ativo, aviso_tipo, aviso_mensagem, mostrar_ultima_atualizacao, ultima_atualizacao"
          )
          .limit(1)
          .maybeSingle();

        if (!ativo || error || !data) return;

        setDados({
          avisoAtivo: data.aviso_ativo === true,
          avisoTipo: data.aviso_tipo || "NOVIDADE",
          avisoMensagem: data.aviso_mensagem || "",
          mostrarUltimaAtualizacao: data.mostrar_ultima_atualizacao === true,
          ultimaAtualizacao: data.ultima_atualizacao || null,
        });
      } catch {
        // View/tabela ainda não criada: mantém tudo desligado.
      }
    };

    carregar();
    const intervalo = window.setInterval(carregar, 5 * 60 * 1000);

    return () => {
      ativo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  return dados;
};

/**
 * Formata a data da última atualização no fuso America/Sao_Paulo:
 * "DD/MM/YYYY às HH:mm"
 */
export const formatarUltimaAtualizacao = (iso: string): string => {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";

  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(data);

  const get = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${get("day")}/${get("month")}/${get("year")} às ${get("hour")}:${get("minute")}`;
};
