import rawQuestions from "./officialExam.json";
import { BLOCKS, TOPICS, blockForTopic, sourcesForTopic, topicBySlug, type GciSource } from "./content";

export type ExamOptionId = "a" | "b" | "c" | "d";

export interface OfficialExamQuestion {
  id: string;
  number: number;
  reserve: boolean;
  question: string;
  options: { id: ExamOptionId; text: string }[];
  correct: ExamOptionId | null;
}

export interface StudyQuestion extends OfficialExamQuestion {
  topicSlug: string;
  topicLabel: string;
  blockLabel: string;
  source: GciSource | undefined;
}

const MAIN_TOPIC_SLUGS = [
  "b1-t1", "b1-t1", "b1-t2", "b1-t2", "b1-t3", "b1-t3", "b1-t4", "b1-t4", "b1-t5", "b1-t5",
  "b1-t6", "b1-t7", "b1-t7", "b1-t8", "b1-t8", "b1-t9", "b1-t9", "b1-t9", "b1-t10", "b2-t1",
  "b4-t15", "b2-t2", "b2-t2", "b2-t3", "b2-t3", "b2-t4", "b2-t5", "b2-t5", "b2-t6", "b2-t6",
  "b2-t7", "b2-t7", "b2-t8", "b2-t8", "b2-t9", "b2-t9", "b2-t10", "b2-t10", "b2-t13", "b2-t13",
  "b2-t14", "b2-t15", "b2-t15", "b2-t16", "b2-t16", "b3-t1", "b3-t2", "b3-t2", "b3-t2", "b3-t3",
  "b3-t4", "b3-t4", "b3-t4", "b2-t17", "b3-t5", "b2-t17", "b3-t6", "b1-t7", "b3-t11", "b3-t10",
  "b3-t10", "b3-t10", "b3-t10", "b3-t11", "b3-t11", "b3-t12", "b3-t12", "b3-t7", "b3-t13", "b3-t14",
  "b3-t14", "b3-t14", "b3-t15", "b2-t2", "b4-t1", "b3-t15", "b3-t4", "b4-t3", "b4-t5", "b4-t4",
  "b2-t1", "b4-t6", "b4-t6", "b4-t11", "b4-t9", "b4-t8", "b4-t9", "b4-t9", "b4-t10", "b4-t10",
  "b4-t11", "b4-t11", "b4-t12", "b4-t13", "b4-t13", "b4-t14", "b4-t14", "b4-t15", "b4-t14", "b4-t14",
] as const;

const RESERVE_TOPIC_SLUGS = ["b1-t4", "b2-t11", "b2-t17", "b2-t13", "b2-t13"] as const;

function topicSlugFor(question: OfficialExamQuestion): string {
  const slug = question.reserve ? RESERVE_TOPIC_SLUGS[question.number - 1] : MAIN_TOPIC_SLUGS[question.number - 1];
  if (!slug) throw new Error(`No hi ha tema assignat a ${question.id}`);
  return slug;
}

export const OFFICIAL_QUESTIONS: StudyQuestion[] = (rawQuestions as OfficialExamQuestion[]).map((question) => {
  const topicSlug = topicSlugFor(question);
  const topic = topicBySlug(topicSlug);
  const block = blockForTopic(topicSlug);
  if (!topic || !block) throw new Error(`No hi ha tema assignat a ${question.id}`);
  return {
    ...question,
    topicSlug,
    topicLabel: `Tema ${block.number}.${topic.number} · ${topic.title}`,
    blockLabel: `Bloc ${block.number} · ${block.title}`,
    source: sourcesForTopic(topic)[0],
  };
});

export const QUESTIONS_BY_TOPIC = TOPICS.map((topic) => ({
  topic,
  block: BLOCKS.find((block) => block.topics.some((item) => item.slug === topic.slug))!,
  questions: OFFICIAL_QUESTIONS.filter((question) => question.topicSlug === topic.slug),
})).filter((group) => group.questions.length > 0);

const MAIN_STUDY_FACTS: Record<number, string> = {
  1: "L'article 62 atribueix al Rei expedir decrets, convocar referèndums i nomenar el Govern; els tractats amb obligacions financeres necessiten autorització de les Corts (article 94).",
  2: "La tutela preferent i sumària i l'empara cobreixen els drets dels articles 14 a 29 i l'objecció de consciència; la llibertat sindical és a l'article 28.",
  3: "L'article 68.4 fixa un mandat de quatre anys per al Congrés, que acaba en complir-se el termini o quan la Cambra és dissolta.",
  4: "L'article 155 exigeix l'aprovació per majoria absoluta del Senat perquè el Govern pugui adoptar mesures de compliment forçós.",
  5: "L'article 97 sotmet la funció executiva i la potestat reglamentària del Govern a la Constitució i a les lleis.",
  6: "Una interpel·lació pot desembocar en una moció en què la Cambra expressi la seva posició; no provoca automàticament cessaments ni qüestions de confiança.",
  7: "L'article 20.4 de la Llei 19/2013 estableix silenci desestimatori quan no es resol dins el termini.",
  8: "El dret d'accés no exigeix motivació ni interès legítim; la motivació voluntària només pot ser considerada en la resolució.",
  9: "Els plans d'igualtat són obligatoris a les empreses de cinquanta persones treballadores o més.",
  10: "Per a majors de setze anys, la rectificació registral es basa en la voluntat declarada, sense diagnòstic, tractament hormonal ni autorització judicial prèvia.",
  11: "L'article 25.2 d'eIDAS equipara jurídicament la signatura electrònica qualificada amb la signatura manuscrita.",
  12: "La pseudonimitat no és anonimat absolut: ha de permetre la reidentificació amb resolució judicial i les garanties legals corresponents.",
  13: "L'article 33 del RGPD fixa, si és possible, un màxim de 72 hores des que el responsable té constància de la violació.",
  14: "Si la norma no fixa termini, la Llei 39/2015 aplica tres mesos; el termini regulat no pot superar sis mesos excepte llei o dret de la UE.",
  15: "En sancions només pecuniàries, reconèixer responsabilitat i pagar voluntàriament donen reduccions acumulables d'almenys el 20% cadascuna.",
  16: "La mesura ORG.3 de la guia CCN-STIC 804 demana documentar almenys el 80% de les activitats rutinàries i també les tasques infreqüents però delicades.",
  17: "EAX, GCM i CCM són modes AEAD basats en AES; CBC, CTR, CFB i OFB no aporten per si sols autenticació integrada.",
  18: "Els serveis declarats transversals són obligatoris i substitueixen els serveis particulars equivalents, no són opcionals ni merament complementaris.",
  19: "FIRe inclou un API de llibreries integrables i un servidor; @firma, SCSP i motors de traducció són solucions diferents.",
  20: "ZBR divideix les pistes en zones i assigna més sectors a les pistes externes, aprofitant la seva circumferència més gran.",
  21: "BYOD amplia la superfície d'atac i complica inventari, actualitzacions, separació de dades i aplicació de polítiques corporatives.",
  22: "El sistema operatiu gestiona recursos, execució i interacció; administrar bases de dades és funció d'un SGBD.",
  23: "En un microkernel només queden al nucli els mecanismes mínims; molts serveis s'executen en espai d'usuari i es comuniquen com clients i servidors.",
  24: "En tipatge dinàmic el tipus es comprova en execució i una variable pot referenciar valors de tipus diferents; no queda fixat necessàriament en compilació.",
  25: "Els tipus algebraics representen alternatives i combinacions de forma exhaustiva, permetent que el compilador detecti casos no tractats.",
  26: "Un data warehouse és orientat a temes, integrat, històric i no volàtil; les modificacions i esborraments constants són propis d'un entorn transaccional.",
  27: "CREATE defineix estructures i és DDL; SELECT consulta dades i INSERT les modifica, mentre DROP també és DDL.",
  28: "Cassandra és una base NoSQL distribuïda de columnes amples; MySQL, Oracle i MariaDB són relacionals.",
  29: "El middleware ofereix una interfície comuna i oculta heterogeneïtat de xarxa, sistema i llenguatge; no elimina protocols ni substitueix la persistència.",
  30: "Separar presentació, negoci i dades redueix l'acoblament i facilita mantenir, provar i desplegar cada capa.",
  31: "hostPID: true comparteix l'espai de noms de processos del node amb el Pod i exposa els processos del host a /proc i ps.",
  32: "La plantilla va anul·lar la pregunta: Flux i Argo CD són pull-based i la contraposició 'modular' versus 'monolític' no descriu sense matisos les seves arquitectures actuals.",
  33: "La plantilla va anul·lar la pregunta perquè classificar alguns protocols en una única capa OSI és ambigu: UDP és transport i ARP opera al límit d'enllaç/xarxa.",
  34: "Un prefix /17 equival a 255.255.128.0; la wildcard és la inversa 0.0.127.255 i 171.x pertany al rang històric de classe B.",
  35: "Un XML ben format té exactament un element arrel, etiquetes correctament imbricades i atributs entre cometes; no exigeix DTD ni ordre alfabètic.",
  36: "importlib és l'API estàndard per importar mòduls dinàmicament; exec/eval no són mecanismes d'importació segurs i subprocess crea un altre procés.",
  37: "Un mapa de calor de risc creua probabilitat i impacte per visualitzar i prioritzar els riscos; no calcula per si sol valors monetaris ni substitueix el registre.",
  38: "UNE-EN 12464-1 tracta la il·luminació de llocs de treball; MAGERIT, ISO 31000 i ISO/IEC 27005 sí que són marcs de risc.",
  39: "La preparació és una fase del cicle de gestió d'incidents, juntament amb detecció/anàlisi, contenció, erradicació, recuperació i lliçons apreses.",
  40: "Un precursor indica que un incident podria passar; un indicador assenyala que està passant o ja ha passat.",
  41: "L'EUPL concedeix ús, reproducció, modificació, distribució, préstec i lloguer sota les seves condicions; no limita l'ús a finalitats públiques o educatives.",
  42: "Al nivell 3 de CMMI els processos estan definits i guiats per estàndards organitzatius, no són només repetibles per projecte ni optimitzats quantitativament.",
  43: "PERT és una tècnica de planificació de projectes basada en xarxes i estimacions temporals; COBIT i ISO 27001 són marcs de govern/seguretat i S3 és un servei.",
  44: "dc:format usa el vocabulari Dublin Core per declarar el tipus de mitjà o format del recurs; no defineix idioma, autoria ni freqüència d'actualització.",
  45: "Els fitxers d'un canal estàndard de Teams s'emmagatzemen a la biblioteca de SharePoint Online de l'equip; OneDrive s'usa principalment en xats.",
  46: "L'agilitat prioritza equips col·laboratius, autoorganitzats i adaptables; no exigeix fases rígides ni elimina les proves o la documentació necessària.",
  47: "RUP és iteratiu i incremental, orientat a casos d'ús i arquitectura; no és un model purament lineal ni prescindeix del modelatge.",
  48: "El Sprint Goal es protegeix negociant l'abast del Sprint Backlog amb el Product Owner; només aquest pot cancel·lar un Sprint si l'objectiu queda obsolet.",
  49: "La barra de Gantt representa durada calendari: 10 hores d'esforç distribuïdes en cinc dies ocupen cinc dies a la planificació.",
  50: "'Ràpid' i 'amigable' no tenen mètrica ni criteri d'acceptació i fan que el requisit no sigui verificable.",
  51: "Una primary key és única i NOT NULL; una restricció UNIQUE pot admetre NULL segons el SGBD i n'hi pot haver diverses per taula.",
  52: "ON DELETE RESTRICT rebutja l'esborrament del pare mentre hi hagi fills referenciant-lo; no elimina, anul·la ni reassigna automàticament.",
  53: "Llegir dades modificades però encara no confirmades és una dirty read; les lectures no repetibles i fantasmes són anomalies diferents.",
  54: "PHP amb Symfony/Composer és desenvolupament web generalista; TensorFlow, PyTorch, scikit-learn, NumPy i pandas estan directament vinculats a IA i dades.",
  55: "El preordre visita arrel, subarbre esquerre i subarbre dret; inordre i postordre situen l'arrel en una posició diferent.",
  56: "MLOps exigeix monitorar rendiment real, qualitat de dades i drift; escollir només la millor mètrica offline pot degradar silenciosament el model.",
  57: "Docs as Code versiona documentació amb el codi, aplica revisió per pull request i automatitza validació/publicació al CI/CD.",
  58: "Microsoft Presidio detecta, analitza i anonimitza informació personal identificable; no és un SGBD, una eina de BI ni un servei de traducció.",
  59: "Segons el calendari oficial de Microsoft utilitzat a la prova, .NET 8 LTS acaba suport el 10 de novembre de 2026.",
  60: "Una classe és el motlle que defineix estat i comportament; un objecte és una instància concreta d'aquesta classe.",
  61: "El polimorfisme permet invocar la mateixa operació i obtenir comportaments diferents segons el tipus real de l'objecte.",
  62: "javac compila fitxers .java a bytecode; java executa classes, javadoc genera documentació i jar empaqueta fitxers.",
  63: "LoginModule de JAAS defineix initialize, login, commit, abort i logout com a mètodes del cicle d'autenticació.",
  64: "NuGet és el gestor de paquets de .NET: resol, instal·la i actualitza biblioteques i dependències del projecte.",
  65: "LINQ to Entities consulta el model conceptual d'Entity Framework des de C# o Visual Basic i el proveïdor tradueix la consulta al magatzem.",
  66: "WSDL descriu contractes de serveis web; SOAP és missatgeria, UDDI és registre i XML és el llenguatge de marcatge base.",
  67: "El back-end s'executa al servidor, aplica la lògica de negoci i accedeix a dades; el front-end és la interfície del client.",
  68: "La caixa negra comprova entrades i sortides sense conèixer el codi intern; caixa blanca i proves estructurals sí que en consideren l'estructura.",
  69: "A ISO/IEC 25010, la tolerància a fallades és una subcaracterística de la fiabilitat, juntament amb disponibilitat i recuperabilitat.",
  70: "La declaració d'accessibilitat publica el grau de conformitat, continguts no accessibles i vies de contacte, queixa i reclamació.",
  71: "Un lector de pantalla converteix la interfície en veu o braille per a persones cegues o amb baixa visió.",
  72: "Accessibilitat significa que tothom pot percebre, comprendre, navegar i interactuar, no només que el web sigui ràpid, atractiu o gratuït.",
  73: "Neo4j modela nodes i relacions i és una base de grafs; HBase, Bigtable i Cassandra són famílies de columnes.",
  74: "El dirty bit marca que una pàgina ha estat modificada i cal escriure-la a disc abans de reemplaçar-la; no és el bit d'accés ni de permisos.",
  75: "Un kernel panic és una aturada deliberada del nucli davant un error crític irrecuperable; no és la caiguda d'una aplicació ni un avís d'espai.",
  76: "CBIR recupera imatges pel seu contingut visual —color, textura i forma— en lloc de basar-se exclusivament en metadades textuals.",
  77: "BLOB desa el binari dins la base de dades i participa en transaccions; BFILE referencia un fitxer extern gestionat pel sistema operatiu.",
  78: "El manteniment predictiu necessita un interval P-F observable: senyals mesurables entre el fall potencial i el fall funcional que permetin anticipar l'acció.",
  79: "La deduplicació conserva una sola còpia física de blocs repetits i substitueix duplicats per referències; no és compressió, xifratge ni replicació.",
  80: "Un playbook d'Ansible és el YAML que declara tasques i estat; l'inventory enumera hosts, un role organitza contingut i un module executa una acció.",
  81: "Amazon S3 és emmagatzematge d'objectes; EBS és bloc, EFS és fitxer compartit i Instance Store és disc efímer local.",
  82: "WLC compara connexions actives respecte del pes; D té 2/1=2, menor que C 20/5=4 i A/B 50/10=35/7=5.",
  83: "En passthrough el balanceador opera amb IP i ports sense acabar TLS ni inspeccionar URL, cookies o capçaleres d'aplicació.",
  84: "Preamble Puncturing evita la porció interferida d'un canal ample i MRU assigna múltiples unitats de recurs; així es manté l'ús del canal de 320 MHz.",
  85: "SNMPv3 afegeix USM amb autenticació, integritat i privacitat; GetBulk i comptadors de 64 bits ja existien a SNMPv2.",
  86: "IEEE 802.3x defineix control de flux Ethernet full-duplex mitjançant trames MAC PAUSE.",
  87: "LDIF és el format textual estàndard per representar i intercanviar entrades i canvis de directoris LDAP.",
  88: "DHCP Snooping diferencia ports fiables, valida missatges i construeix una taula d'enllaços per bloquejar servidors DHCP falsos.",
  89: "La pregunta va ser anul·lada. DLCI és propi de Frame Relay; LER, LSR i RSVP-TE apareixen en entorns MPLS, però la plantilla no valida cap resposta.",
  90: "IS-IS encapsula directament sobre capa 2 i no depèn d'IP per formar adjacències, cosa que redueix exposició al stack IP del router.",
  91: "Wi-Fi usa CSMA/CA perquè no pot detectar col·lisions com Ethernet; intenta evitar-les escoltant el medi i aplicant backoff.",
  92: "Channel Bonding combina canals Wi-Fi adjacents en un de més ample; MIMO combina fluxos espacials i Carrier Aggregation és terminologia cel·lular.",
  93: "IKE autentica els extrems, negocia algoritmes i crea Security Associations; ESP/AH protegeixen el trànsit després de la negociació.",
  94: "CIDR usa prefixos de longitud variable i permet sumaritzar rutes jeràrquicament; NAT, ARP i DHCP resolen altres funcions.",
  95: "6LoWPAN adapta i comprimeix IPv6 per a enllaços de baixa potència; MQTT, CoAP i AMQP són protocols de missatgeria o aplicació.",
  96: "IMS usa SIP per iniciar, modificar i finalitzar sessions multimèdia; H.323, MGCP i SCCP no són el protocol central de control d'IMS.",
  97: "Diameter presta AAA a IMS; RTP transporta mitjans, SIP senyalitza sessions i IPsec pot protegir comunicacions.",
  98: "Geofencing defineix una frontera geogràfica virtual i dispara accions en entrar, sortir o romandre a l'àrea.",
  99: "Jitter és la variació del retard entre paquets; latència, pèrdua i ample de banda són mètriques diferents.",
  100: "Per protegir veu i vídeo davant congestió cal classificar, marcar i posar en cues, i aplicar shaping/policing segons la política; FIFO no diferencia trànsit.",
};

const RESERVE_STUDY_FACTS: Record<number, string> = {
  1: "La Decisió de la Dècada Digital defineix unicorn com empresa tecnològica posterior a 1990 amb valoració, venda o sortida a borsa superior a 1.000 milions de dòlars.",
  2: "Un òrgan auditor ENS ha de garantir imparcialitat i independència i evitar conflictes d'interès segons les ITS aplicables i ISO/IEC 17065.",
  3: "TED-LIUM 3 és un corpus de xerrades amb àudio i transcripcions per a reconeixement de veu; UNBIS, AAT i MeSH són vocabularis o sistemes documentals.",
  4: "CloudTrail registra activitat API, GuardDuty detecta amenaces amb analítica i Security Hub agrega i normalitza troballes de seguretat.",
  5: "L'annex A.1 de la CCN-STIC 140 classifica productes de control d'accés a xarxa, no eines de pedaços, bases de dades o configuració de routers.",
};

function studyFactFor(question: StudyQuestion) {
  return question.reserve ? RESERVE_STUDY_FACTS[question.number] : MAIN_STUDY_FACTS[question.number];
}

export function explanationFor(question: StudyQuestion, option: { id: ExamOptionId; text: string }) {
  const topic = topicBySlug(question.topicSlug)!;
  const fact = studyFactFor(question);
  if (!question.correct) {
    return `La pregunta va quedar anul·lada a la plantilla definitiva. No es pot considerar cap opció com a resposta oficial única. ${fact} Convé contrastar l'opció ${option.id.toUpperCase()} amb ${topic.title.toLowerCase()}.`;
  }
  const correctText = question.options.find((item) => item.id === question.correct)!.text;
  if (option.id === question.correct) {
    return `És la resposta de la plantilla oficial. ${fact}`;
  }
  return `Aquesta opció afirma «${option.text}», però no s'ajusta a la distinció aplicable. ${fact} Per això la resposta que resol l'enunciat és «${correctText}».`;
}

export function studyGuideFor(question: StudyQuestion) {
  const topic = topicBySlug(question.topicSlug)!;
  return {
    summary: topic.summary,
    points: topic.subtopics.slice(0, 5),
    sources: sourcesForTopic(topic),
  };
}

export const STUDY_DOCUMENTS = [
  {
    id: "constitucio",
    title: "Constitució espanyola",
    status: "Programa oficial",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229",
    description: "Corona, drets fonamentals, Corts, Govern, Tribunal Constitucional i organització territorial.",
    focus: ["Articles 53, 62, 68, 97 i 155", "Drets amb tutela preferent i recurs d'empara", "Relacions entre el Govern i les Corts"],
    topicSlugs: ["b1-t1", "b1-t2", "b1-t3"],
  },
  {
    id: "estatut",
    title: "Estatut d'autonomia de Catalunya",
    status: "Complementari",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2006-13087",
    description: "Marc institucional i competencial de Catalunya. És útil com a cultura administrativa, però no figura com a epígraf propi del programa estatal GSI 2026.",
    focus: ["Drets, deures i principis rectors", "Institucions de la Generalitat", "Competències i relacions amb l'Estat"],
    topicSlugs: [],
  },
  {
    id: "transparencia",
    title: "Llei 19/2013 de transparència",
    status: "Programa oficial",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2013-12887",
    description: "Publicitat activa, dret d'accés, límits, tramitació i bon govern.",
    focus: ["Absència d'obligació de motivar la sol·licitud", "Terminis de resolució", "Silenci administratiu desestimatori"],
    topicSlugs: ["b1-t4"],
  },
  {
    id: "igualtat",
    title: "Igualtat i drets LGTBI",
    status: "Programa oficial",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2007-6115",
    secondaryUrl: "https://www.boe.es/buscar/act.php?id=BOE-A-2023-5366",
    description: "LO 3/2007 i Llei 4/2023: plans d'igualtat, no-discriminació i rectificació registral.",
    focus: ["Llindar de 50 persones treballadores", "Igualtat efectiva", "Autodeterminació registral a partir dels 16 anys"],
    topicSlugs: ["b1-t5"],
  },
  {
    id: "identitat-dades",
    title: "eIDAS, RGPD i drets digitals",
    status: "Programa oficial",
    url: "https://eur-lex.europa.eu/eli/reg/2014/910/oj",
    secondaryUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj",
    description: "Signatura qualificada, serveis de confiança, pseudonimització, bretxes i protecció de dades.",
    focus: ["Efectes de la signatura electrònica qualificada", "Notificació de bretxes en 72 hores", "Pseudonimització i reidentificació"],
    topicSlugs: ["b1-t6", "b1-t7"],
  },
  {
    id: "procediment",
    title: "Llei 39/2015 del procediment administratiu",
    status: "Programa oficial",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565",
    description: "Terminis, silenci, notificacions, tramitació i procediment sancionador.",
    focus: ["Termini supletori de tres mesos", "Límit general de sis mesos", "Reduccions per reconeixement i pagament voluntari"],
    topicSlugs: ["b1-t8"],
  },
  {
    id: "ens",
    title: "ENS i administració digital",
    status: "Programa oficial",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191",
    secondaryUrl: "https://www.ccn-cert.cni.es/guias/guias-series-ccn-stic/800-guia-esquema-nacional-de-seguridad.html",
    description: "Reial decret 311/2022, guies CCN-STIC, serveis transversals, FIRe i gestió d'incidents.",
    focus: ["Mesures organitzatives, operacionals i de protecció", "Criptografia i auditoria", "Serveis comuns i cicle de vida dels ciberincidents"],
    topicSlugs: ["b1-t9", "b1-t10", "b2-t11", "b2-t13"],
  },
  {
    id: "accessibilitat",
    title: "Accessibilitat del sector públic",
    status: "Programa oficial",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2018-12699",
    description: "Reial decret 1112/2018, declaració d'accessibilitat, mecanismes de contacte i tecnologies de suport.",
    focus: ["Contingut de la declaració", "Perceptible, operable, comprensible i robust", "Lectors de pantalla i alternatives"],
    topicSlugs: ["b3-t14"],
  },
] as const;

export function questionCountForDocument(topicSlugs: readonly string[]) {
  return OFFICIAL_QUESTIONS.filter((question) => topicSlugs.includes(question.topicSlug)).length;
}
