// Adicione aqui os caminhos que devem exibir a vitrine no domínio principal.
export const ROTAS_VITRINE = [
  "/admin",
  "/modelo",
  "/teste",
];

const DOMINIOS_PRINCIPAIS = ["compraacelerada.com.br", "www.compraacelerada.com.br"];
const DOMINIOS_PREVIEW = [
  "localhost", "admin.localhost", "127.0.0.1", "starter-gem-nest.lovable.app",
  "id-preview--80c0d6cf-a1b4-4747-ae00-0b7fac32b8c1.lovable.app",
  "80c0d6cf-a1b4-4747-ae00-0b7fac32b8c1.lovableproject.com",
  "id-preview--9c6481fc-ff68-4ff9-bb9d-2fb2556f6c7d.lovable.app",
  "9c6481fc-ff68-4ff9-bb9d-2fb2556f6c7d.lovableproject.com",
  "id-preview--50e5e7b8-d404-44a9-8636-22a6e690db6b.lovable.app",
  "50e5e7b8-d404-44a9-8636-22a6e690db6b.lovableproject.com",
  "[::1]",
];

// Endereços de rede local usados ao rodar o site no computador (ex.: 192.168.0.10).
// Um IP nunca é subdomínio de vendedor, então os catálogos não são afetados.
const IP_REDE_LOCAL = /^(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01])|127\.\d{1,3})\.\d{1,3}\.\d{1,3}$/;

export function isVitrineLocation(hostname: string, pathname: string): boolean {
  // O domínio sem www redireciona para www em produção; ambos são explícitos.
  // O ponto final é aceito por DNS e não altera a identidade do domínio.
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  const path = pathname.replace(/\/+$/, "") || "/";
  return (DOMINIOS_PRINCIPAIS.includes(host) || DOMINIOS_PREVIEW.includes(host) || IP_REDE_LOCAL.test(host))
    && (path === "/" || ROTAS_VITRINE.includes(path));
}

// Mesmo contato comercial já utilizado no rodapé do catálogo.
export const VITRINE_WHATSAPP = "https://wa.me/5594991894540?text=" + encodeURIComponent(
  "Olá! Quero ter meu site Compra Acelerada. Como faço?",
);