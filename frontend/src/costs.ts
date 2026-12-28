import type { AwsCosts, CostLine } from "./api";

export const NO_PROJECT = ""; // el que AWS no diu de quin projecte és
export const ALL = "tot";

const TINY = 0.00005;

export const dollars = (n: number) => {
  const value = Math.abs(n) < 0.005 ? 0 : n; // que no surti «-0,00»
  if (value === 0 && Math.abs(n) >= TINY) return "< 0,01 $";
  return `${value.toLocaleString("ca-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
};
export const euros = (n: number, rate: number) =>
  `${(Math.abs(n) < 0.005 ? 0 : n / rate).toLocaleString("ca-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

// Migdia: així la data no canvia de mes en cap zona horària.
const at = (month: string) => new Date(`${month}T12:00:00`);
export const monthName = (month: string) => at(month).toLocaleDateString("ca-ES", { month: "long", year: "numeric" });
export const monthShort = (month: string) => at(month).toLocaleDateString("ca-ES", { month: "short" }).replace(".", "");

export const sum = (lines: { dollars: number }[]) => lines.reduce((total, x) => total + x.dollars, 0);

export function months(costs: AwsCosts): string[] {
  return [...new Set([...costs.lines, ...costs.charges].map((x) => x.month))].sort();
}

export interface Bill { used: number; credits: number; tax: number; toPay: number }

/** La factura d'un mes. El que es paga és la suma de tots els càrrecs, tal com la fa AWS. */
export function bill(costs: AwsCosts, month: string): Bill {
  const charges = costs.charges.filter((c) => c.month === month);
  const tax = sum(charges.filter((c) => c.kind === "Tax"));
  const credits = sum(charges.filter((c) => /credit|discount|refund/i.test(c.kind)));
  const toPay = sum(charges);
  const cents = (n: number) => Math.round(n * 100) / 100; // sense restes: si els crèdits ho cobreixen, és zero
  return { used: cents(toPay - tax - credits), credits: cents(credits), tax: cents(tax), toPay: cents(toPay) };
}

// Nom planer de cada servei i per a què serveix. El que no hi sigui surt amb el nom d'AWS.
const SERVICES: [RegExp, string, string][] = [
  [/^Amazon Route 53$/, "Route 53", "Les adreces web (DNS)"],
  [/Registrar/, "Registre de dominis", "La compra i renovació anual dels dominis"],
  [/^Claude (.+?) \(/, "Claude $1", "Intel·ligència artificial, a través de Bedrock"],
  [/^Amazon Bedrock$/, "Bedrock, altres models", "Intel·ligència artificial que no és Claude"],
  [/SageMaker/, "SageMaker", "Entrenament de models"],
  [/Secrets Manager/, "Secrets Manager", "On es guarden les claus i contrasenyes"],
  [/Simple Storage/, "S3", "Fitxers, imatges i còpies de seguretat"],
  [/^EC2 - Other$/, "Discos i còpies de disc", "Discos i les seves còpies (EC2)"],
  [/Elastic Compute Cloud/, "EC2", "Servidors"],
  [/Load Balancing/, "Balancejador de càrrega", "Reparteix les visites entre servidors"],
  [/Virtual Private Cloud/, "VPC", "Adreces IP públiques"],
  [/Polly/, "Polly", "La veu que llegeix en veu alta"],
  [/API Gateway/, "API Gateway", "L'entrada de les peticions de les webs"],
  [/Lambda/, "Lambda", "El codi de les webs"],
  [/CloudFront/, "CloudFront", "Serveix les pàgines de pressa"],
  [/CloudWatch/, "CloudWatch", "Registres i mesures"],
  [/Simple Email/, "SES", "Correu que envien les webs"],
  [/Cost Explorer/, "Cost Explorer", "Consultar aquests mateixos costos"],
  [/Payment Cryptography/, "Payment Cryptography", "Xifratge de pagaments"],
  [/Transcribe/, "Transcribe", "El dictat"],
];

export function serviceName(service: string): { name: string; about: string } {
  for (const [match, name, about] of SERVICES) {
    const found = match.exec(service);
    if (found) return { name: name.replace("$1", found[1] ?? ""), about };
  }
  return { name: service.replace(/^(Amazon|AWS) /, ""), about: "" };
}

const REGIONS: Record<string, string> = {
  EU: "Irlanda", EUC1: "Frankfurt", EUS2: "Espanya", EUW2: "Londres", EUW3: "París", EUN1: "Estocolm", USE1: "Virgínia",
};

const USAGES: [RegExp, string][] = [
  [/HostedZone/, "Zones: 0,50 $ al mes per domini"],
  [/DNS-Queries/, "Consultes DNS"],
  [/Route53-Domains/, "Domini, un any"],
  [/CacheRead/, "Text reaprofitat (memòria cau)"],
  [/CacheWrite/, "Text desat a la memòria cau"],
  [/InputTokenCount/, "Text que llegeix el model"],
  [/OutputTokenCount/, "Text que escriu el model"],
  [/^(.+)-input-tokens/, "$1: text que llegeix"],
  [/^(.+)-output-tokens/, "$1: text que escriu"],
  [/^Train:(.+)/, "Entrenament ($1)"],
  [/AWSSecretsManager-Secrets/, "Claus guardades"],
  [/AWSSecretsManagerAPIRequest/, "Lectures de claus"],
  [/ApiGatewayHttpRequest/, "Peticions"],
  [/Requests-Tier1/, "Pujades i llistats"],
  [/Requests-Tier2/, "Lectures"],
  [/TagStorage/, "Etiquetes dels fitxers"],
  [/TimedStorage/, "Espai ocupat"],
  [/SnapshotArchiveStorage/, "Còpies de disc arxivades"],
  [/SnapshotUsage/, "Còpies de disc"],
  [/VolumeUsage/, "Discos"],
  [/BoxUsage:(.+)/, "Servidor $1"],
  [/LoadBalancerUsage/, "Hores en marxa"],
  [/PublicIPv4/, "Adreces IP públiques"],
  [/SynthesizeSpeech/, "Text llegit en veu alta"],
  [/Outbound-Email/, "Correus enviats"],
  [/APIRequest$/, "Consultes a 0,01 $"],
  [/Out-(O?)Bytes/, "Dades enviades"],
];

/** «EUC1-MP:EUC1_InputTokenCount-Units» → «Text que llegeix el model · Frankfurt». */
export function usageName(usage: string): string {
  const [, region = "", rest = ""] = /^([A-Z]{2,3}\d?)-(.+)$/.exec(usage) ?? [];
  const known = REGIONS[region];
  const text = known ? rest : usage;
  const hit = USAGES.map(([match, name]) => ({ name, found: match.exec(text) })).find((x) => x.found);
  const name = hit ? hit.name.replace("$1", hit.found?.[1] ?? "") : text;
  return known ? `${name} · ${known}` : name;
}

export interface Part { name: string; dollars: number }
export interface ServiceCost { service: string; dollars: number; projects: { key: string; dollars: number }[]; parts: Part[]; deduced: boolean }

const byCost = (a: { dollars: number }, b: { dollars: number }) => b.dollars - a.dollars;

function group(lines: CostLine[], key: (x: CostLine) => string): [string, CostLine[]][] {
  const groups = new Map<string, CostLine[]>();
  for (const x of lines) groups.set(key(x), [...(groups.get(key(x)) ?? []), x]);
  return [...groups];
}

/** Cada servei, del més car al més barat, amb els conceptes que el formen. */
export function byService(lines: CostLine[], order: string[]): ServiceCost[] {
  return group(lines, (x) => x.service)
    .map(([service, own]) => ({
      service,
      dollars: sum(own),
      projects: order.map((key) => ({ key, dollars: sum(own.filter((x) => x.project === key)) })).filter((p) => p.dollars >= TINY),
      parts: group(own, (x) => usageName(x.usage)).map(([name, rows]) => ({ name, dollars: sum(rows) })).sort(byCost),
      deduced: own.some((x) => x.deduced),
    }))
    .sort(byCost);
}

/** Marques rodones per a l'eix, de zero al primer valor que cobreix el màxim. */
export function ticks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough;
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => Number((i * step).toPrecision(6)));
}
