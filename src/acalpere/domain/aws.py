"""AWS (apunts d'estudi): necessitats pròpies i nivell de coneixement de cada fitxa."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

LEVELS = (1, 2, 3, 4)  # 1 = no en tinc idea (vermell) … 4 = ho domino (verd); sense marca = 0


@dataclass(frozen=True)
class CustomNeed:
    id: int | None
    name: str
    tagline: str
    what: str
    services: list[dict] = field(default_factory=list)  # [{"name": ..., "why": ...}]
    created_at: datetime | None = None


@dataclass(frozen=True)
class SavedAnswer:
    """Resposta del tutor desada al «calaix de sastre», titulada amb la pregunta."""

    id: int | None
    question: str
    answer: str
    created_at: datetime | None = None


@dataclass
class Highlight:
    """Fragment del temari GCI que l'opositor ha subratllat per repassar-lo."""

    id: int | None
    topic: str
    part: int
    text: str
    created_at: datetime | None = None


@dataclass(frozen=True)
class ExamMiss:
    """Pregunta del simulacre Professional (SAP-C02) que s'ha fallat, desada per repetir-la."""

    id: int | None
    domain: str  # clau del domini de l'examen (EXAM_DOMAINS)
    question: dict  # {"question", "options", "correct", "explanations", "topic"}
    created_at: datetime | None = None


@dataclass(frozen=True)
class ExamDomain:
    """Domini de l'examen AWS Certified Solutions Architect - Professional (SAP-C02)."""

    key: str
    name: str
    weight: int  # % de l'examen
    areas: tuple[str, ...]  # focus de cada pregunta, per variar-les i cobrir el domini


# Pesos i continguts segons la guia oficial de l'examen SAP-C02.
EXAM_DOMAINS = {
    d.key: d
    for d in (
        ExamDomain(
            "org",
            "Disseny per a organitzacions complexes",
            26,
            (
                "connectivitat híbrida i entre VPC: Transit Gateway, Direct Connect (gateway, "
                "VIF), Site-to-Site VPN, PrivateLink i DNS híbrid amb Route 53 Resolver",
                "estratègia multicompte amb AWS Organizations, OU, SCP i Control Tower",
                "identitat i accés entre comptes: IAM Identity Center, federació, rols entre "
                "comptes, polítiques basades en recursos i AWS RAM",
                "seguretat centralitzada: trail d'organització de CloudTrail, Security Hub, "
                "GuardDuty i Config amb administrador delegat i agregadors",
                "xifratge multicompte amb KMS: polítiques de clau, grants i claus multiregió",
                "arquitectures resilients multiregió: Route 53, Global Accelerator, Aurora "
                "Global Database i DynamoDB global tables",
                "visibilitat i control de costos: facturació consolidada, etiquetes d'assignació, "
                "AWS Budgets, CUR i Savings Plans compartits",
                "segmentació i inspecció de xarxa: VPC d'inspecció, Network Firewall, Gateway "
                "Load Balancer i IPAM",
            ),
        ),
        ExamDomain(
            "nova",
            "Disseny de solucions noves",
            29,
            (
                "estratègia de desplegament: CloudFormation StackSets, CDK, blue/green, canary, "
                "CodeDeploy i Service Catalog",
                "continuïtat de negoci: backup and restore, pilot light, warm standby i "
                "multi-site, RTO i RPO, AWS Backup i Elastic Disaster Recovery",
                "seguretat d'aplicacions: WAF, Shield Advanced, Cognito, Secrets Manager i "
                "xifratge en repòs i en trànsit",
                "fiabilitat i desacoblament: SQS, SNS, EventBridge, Step Functions i Auto Scaling",
                "rendiment: CloudFront, ElastiCache, DAX, rèpliques de lectura i bases de dades "
                "per propòsit",
                "cost en el disseny: Spot, Graviton, classes d'S3 i cicle de vida, serverless",
                "dades i analítica: Kinesis, MSK, Glue, Athena, Lake Formation i Redshift",
                "híbrid i edge: Storage Gateway, FSx, Outposts i Local Zones",
            ),
        ),
        ExamDomain(
            "millora",
            "Millora contínua de solucions existents",
            25,
            (
                "excel·lència operativa: observabilitat amb CloudWatch i X-Ray, Systems Manager "
                "i automatització de runbooks",
                "millores de seguretat: remediació amb regles de Config, IAM Access Analyzer, "
                "pegats i rotació de secrets",
                "colls d'ampolla de rendiment: dimensionament, Compute Optimizer, memòria cau i "
                "escalat de bases de dades",
                "fiabilitat: punts únics de fallada, reintents amb backoff, limitació i health "
                "checks",
                "optimització de costos: Trusted Advisor, recursos infrautilitzats, opcions de "
                "compra i costos de transferència de dades",
                "millora del desplegament: CI/CD, infraestructura immutable i rollback",
            ),
        ),
        ExamDomain(
            "migracio",
            "Migració i modernització",
            20,
            (
                "avaluació de la cartera: les 7 R, Migration Hub, Application Discovery Service "
                "i Migration Evaluator",
                "migració de servidors amb Application Migration Service (MGN)",
                "migració de bases de dades: DMS, SCT, homogènia o heterogènia, CDC i Babelfish",
                "transferència de grans volums: DataSync, Snow Family, Transfer Family i ample "
                "de banda de Direct Connect",
                "modernització a contenidors: ECS, EKS, Fargate i App2Container",
                "modernització a serverless i bases de dades per propòsit: Lambda, API Gateway, "
                "DynamoDB i Aurora Serverless",
                "llicències i directori: BYOL, Dedicated Hosts, License Manager, AD Connector i "
                "Managed Microsoft AD",
            ),
        ),
    )
}
