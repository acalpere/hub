import type { TopicSummary } from "./types";

// Bloc 3 · Desenvolupament de sistemes.
export const B3: Record<string, TopicSummary> = {
  "b3-t1": {
    idea: "El cicle de vida ordena totes les activitats d'un sistema, des de la idea fins a la retirada. Cal saber-ne les fases, comparar els models (cascada, V, incremental, espiral, prototipatge, àgil) i saber triar-ne un segons el risc i la incertesa del projecte.",
    parts: [
      {
        points: [
          "Fases: planificació i viabilitat, anàlisi de requisits, disseny (arquitectònic i detallat), construcció, proves, implantació i manteniment, fins a la retirada.",
          "Cada fase té entrades, activitats, lliurables i criteris de sortida. Processos de suport transversals: gestió de projecte, qualitat, seguretat i gestió de la configuració.",
          "Normes: ISO/IEC/IEEE 12207 (processos del cicle de vida del programari) i 15288 (del sistema). A l'Administració espanyola, Métrica v3: planificació (PSI), desenvolupament (EVS, ASI, DSI, CSI, IAS) i manteniment (MSI), amb interfícies de gestió de projectes, qualitat, seguretat i configuració.",
          "Com més tard es detecta un error, més car és de corregir.",
        ],
      },
      {
        points: [
          "Cascada (Royce): fases seqüencials amb lliurables documentats. És simple i controlable, però rígida, i l'usuari veu el producte al final. Només convé amb requisits estables.",
          "Model en V: cada fase de desenvolupament té un nivell de proves que la verifica (requisits ↔ acceptació, disseny ↔ sistema i integració, codi ↔ unitàries).",
          "Incremental: s'entrega per parts funcionals que es van afegint. Iteratiu: es refina el mateix sistema en cicles. Sovint es combinen.",
          "Espiral (Boehm): iteracions guiades per l'anàlisi de riscos, amb quatre quadrants: objectius, riscos, desenvolupament i planificació. Indicat per a projectes grans i arriscats.",
          "Prototipatge: d'usar i llençar (per aclarir requisits) o evolutiu (el prototip esdevé el sistema). RAD: desenvolupament ràpid amb eines i iteracions curtes.",
        ],
      },
      {
        points: [
          "Manifest Àgil (2001), quatre valors: individus i interaccions per sobre de processos i eines; programari que funciona per sobre de documentació exhaustiva; col·laboració amb el client per sobre de negociació contractual; resposta al canvi per sobre de seguir un pla. També té 12 principis.",
          "Marcs: Scrum, Kanban, XP (programació en parella, TDD, integració contínua) i, a escala, SAFe i LeSS.",
          "Lliurament continu: cada canvi passa per una cadena automatitzada i queda preparat per desplegar. El desplegament continu el posa en producció automàticament.",
        ],
      },
      {
        points: [
          "Criteris: estabilitat dels requisits, mida i criticitat, risc tecnològic, disponibilitat de l'usuari, marc contractual i normatiu, i experiència de l'equip.",
          "Requisits estables i contracte tancat: model predictiu (cascada o V). Requisits canviants i usuari disponible: àgil. Risc tecnològic alt: espiral o prototips.",
          "Portes de control (quality gates): punts de decisió entre fases o versions amb criteris objectius (proves superades, cobertura, seguretat, aprovació del responsable).",
          "Lliurables típics: pla del projecte, especificació de requisits (ERS), documents de disseny, codi, pla i informes de proves, manuals i acta d'acceptació.",
        ],
      },
    ],
  },
  "b3-t2": {
    idea: "Gestionar un projecte de programari és controlar l'abast, el temps, el cost, el risc i la qualitat. Es pot fer amb enfocaments predictius (PMBOK, PRINCE2, Métrica) o àgils (Scrum, Kanban), integrant la seguretat i l'operació des del principi (DevSecOps).",
    parts: [
      {
        points: [
          "Abast: què s'inclou i què no, amb una EDT o un product backlog.",
          "Estimació: punts de funció (IFPUG, COSMIC), COCOMO II, PERT, judici d'experts i, en àgil, punts d'història.",
          "Dependències entre tasques i entre equips. Recursos: perfils, assignació i anivellament.",
          "Riscos: identificar, analitzar (probabilitat i impacte), planificar la resposta i seguir-los. Marcs de gestió: PMBOK (PMI), PRINCE2 (basat en processos i en la justificació de negoci) i ISO 21500.",
        ],
      },
      {
        points: [
          "Mètriques de projecte: desviacions de temps i de cost (valor guanyat), avanç, productivitat i defectes.",
          "Mètriques àgils: velocitat (punts completats per sprint), gràfics burndown i burnup, lead time i cycle time.",
          "Govern: comitè de direcció, rols (patrocinador, cap de projecte, propietari del producte), informes d'estat, gestió de canvis i escalat.",
          "Indicadors semàfor i quadre de comandament del projecte per a la direcció.",
        ],
      },
      {
        points: [
          "Rols (Scrum Guide 2020): Product Owner (maximitza el valor i gestiona el product backlog), Scrum Master (líder servent que facilita i treu impediments) i Developers (construeixen l'increment). Equip petit, normalment de 10 persones o menys.",
          "Esdeveniments: l'sprint (màxim un mes, de durada fixa), la planificació de l'sprint (fins a 8 hores per a un sprint d'un mes), la Daily Scrum (15 minuts), la revisió de l'sprint (fins a 4 hores) i la retrospectiva (fins a 3 hores).",
          "Artefactes amb el seu compromís: product backlog (objectiu del producte), sprint backlog (objectiu de l'sprint) i increment (definició de fet o Definition of Done).",
          "Pilars empírics: transparència, inspecció i adaptació. Valors: compromís, focus, obertura, respecte i coratge.",
        ],
      },
      {
        points: [
          "Kanban: visualitzar el flux en un tauler (columnes per estat), limitar el treball en curs (WIP), gestionar el flux, fer explícites les polítiques i millorar de manera evolutiva.",
          "Límits WIP: obliguen a acabar abans de començar, i així es redueixen les esperes i es fan visibles els colls d'ampolla.",
          "Mètriques: lead time (de la petició a l'entrega), cycle time (del començament a l'entrega), throughput i diagrama de flux acumulat.",
          "Llei de Little: treball en curs = throughput × temps de cicle.",
        ],
      },
      {
        points: [
          "DevOps: cultura i pràctiques que uneixen desenvolupament i operació (automatització, responsabilitat compartida, retroalimentació ràpida).",
          "DevSecOps: integrar la seguretat a tot el cicle (shift left). Inclou modelatge d'amenaces, anàlisi estàtica (SAST), anàlisi dinàmica (DAST), anàlisi de dependències (SCA), escaneig d'imatges, gestió de secrets i polítiques com a codi.",
          "Mètriques DORA: freqüència de desplegament, temps d'espera dels canvis, taxa de fallada dels canvis i temps de recuperació.",
          "A l'Administració: compatible amb l'ENS (desenvolupament segur, mesura [mp.sw]) i amb les guies del CCN.",
        ],
      },
    ],
  },
  "b3-t3": {
    idea: "Bons requisits són la base de tot projecte: s'obtenen de les persones i de la documentació, es representen (casos d'ús, històries), es classifiquen (funcionals i no funcionals), es prioritzen i es gestionen amb traçabilitat i control de canvis.",
    parts: [
      {
        points: [
          "Entrevistes: estructurades, semiestructurades o obertes, amb preparació i acta.",
          "Tallers: JAD (Joint Application Design), pluja d'idees i focus groups.",
          "Observació directa (etnografia) i aprenentatge de la feina real dels usuaris.",
          "Anàlisi de documentació, normativa i formularis, i enginyeria inversa dels sistemes existents. Qüestionaris quan hi ha molts usuaris.",
        ],
      },
      {
        points: [
          "Prototips: de baixa fidelitat (paper, wireframes) i d'alta fidelitat (interactius), per validar requisits amb l'usuari.",
          "Casos d'ús (UML): actors, escenari principal, escenaris alternatius, precondicions i postcondicions. Relacions include i extend.",
          "Històries d'usuari: «Com a [rol] vull [funcionalitat] per [benefici]». Criteris INVEST: independents, negociables, valuoses, estimables, petites (small) i provables (testable).",
          "Criteris d'acceptació: condicions verificables, sovint en format Gherkin (Donat, Quan, Llavors), que són la base del BDD.",
        ],
      },
      {
        points: [
          "Funcionals: què ha de fer el sistema (funcions, dades i regles de negoci).",
          "No funcionals: com ho ha de fer. Rendiment, disponibilitat, seguretat, usabilitat, accessibilitat, mantenibilitat, portabilitat i compliment legal (RGPD, ENS, accessibilitat). Model ISO/IEC 25010.",
          "Restriccions: tecnologia imposada, pressupost, terminis i normativa.",
          "Un requisit no funcional ha de ser mesurable, per exemple: temps de resposta inferior a 2 segons per al 95 % de les peticions.",
        ],
      },
      {
        points: [
          "Mètode MoSCoW: Must (imprescindible), Should (important), Could (desitjable) i Won't (aquesta vegada no).",
          "Altres tècniques: model Kano (bàsics, de rendiment, sorprenents), valor davant cost o esforç, votació amb punts i WSJF (SAFe).",
          "Negociació amb les parts interessades: matriu de poder i interès i cerca de solucions on tothom guanyi.",
          "Gestió de conflictes: aclarir els objectius de negoci, decisió del Product Owner o d'un comitè i registre de les decisions.",
        ],
      },
      {
        points: [
          "ERS (especificació de requisits del programari): ISO/IEC/IEEE 29148, successora de l'IEEE 830.",
          "Qualitats d'un bon requisit: correcte, inequívoc, complet, coherent, verificable, modificable, traçable i prioritzat.",
          "Línia base de requisits: versió aprovada que només es pot canviar amb control de canvis.",
          "Traçabilitat bidireccional: requisit ↔ disseny ↔ codi ↔ prova, amb una matriu de traçabilitat. Permet analitzar l'impacte d'un canvi i garantir la cobertura de les proves.",
        ],
      },
    ],
  },
  "b3-t4": {
    idea: "Del món real a les taules: model entitat-relació, transformació al model relacional, normalització per evitar anomalies, disseny físic (índexs i particions) i control de la concurrència perquè moltes transaccions alhora no corrompin les dades.",
    parts: [
      {
        points: [
          "Model E-R (Chen, 1976): entitats (fortes i febles), atributs (simples, compostos, multivaluats i derivats), relacions, cardinalitats (1:1, 1:N, N:M) i participació (obligatòria o opcional).",
          "Model E-R estès: generalització i especialització (jerarquies, que poden ser totals o parcials i disjuntes o solapades) i agregació.",
          "Les regles de negoci es converteixen en restriccions: cardinalitats, dominis, unicitat i restriccions de comprovació.",
        ],
      },
      {
        points: [
          "Cada entitat es converteix en una taula, amb la seva clau primària.",
          "Relació 1:N: la clau primària del costat 1 passa com a clau forana al costat N.",
          "Relació N:M: es crea una taula intermèdia amb les dues claus foranes, que juntes formen la clau primària, i els atributs propis de la relació.",
          "Relació 1:1: clau forana en un dels dos costats (preferiblement el que té participació obligatòria) o fusió de les dues taules.",
          "Jerarquies: una taula per al supertipus i una per a cada subtipus, una sola taula amb discriminador, o una taula per subtipus amb tots els atributs.",
        ],
      },
      {
        points: [
          "Dependència funcional X → Y: cada valor de X determina un únic valor de Y.",
          "1FN: valors atòmics, sense grups repetitius. 2FN: 1FN i cap atribut no clau depèn només d'una part de la clau. 3FN: 2FN i sense dependències transitives entre atributs no clau.",
          "BCNF (Boyce-Codd): tot determinant és clau candidata. És més estricta que la 3FN. 4FN: sense dependències multivaluades. 5FN: sense dependències de combinació.",
          "Objectiu de normalitzar: eliminar redundància i anomalies d'inserció, actualització i esborrat. A vegades es desnormalitza conscientment per rendiment (data warehouse).",
        ],
      },
      {
        points: [
          "Disseny lògic: taules, claus, restriccions i vistes, independent del SGBD concret.",
          "Disseny físic: tipus de dades, índexs (arbre B+, hash, bitmap, compostos, de cobertura), espais de taules, particions i paràmetres d'emmagatzematge.",
          "Particionament horitzontal (per rang, llista o hash de files) i vertical (per columnes). El sharding distribueix les particions entre servidors.",
          "Els índexs acceleren les lectures però alenteixen les escriptures i ocupen espai. Es decideixen segons els plans d'execució de les consultes reals.",
        ],
      },
      {
        points: [
          "Bloqueig: compartit (lectura) i exclusiu (escriptura). Protocol de bloqueig en dues fases (2PL): una fase de creixement i una de decreixement, que garanteix la serialitzabilitat.",
          "MVCC (control de concurrència multiversió): els lectors veuen una instantània i no bloquegen els escriptors (PostgreSQL, Oracle, InnoDB de MySQL).",
          "Nivells d'aïllament i anomalies: lectura bruta, lectura no repetible i fantasmes. SERIALIZABLE les evita totes. Hi ha també l'aïllament d'instantània (snapshot isolation).",
          "Interbloqueig: dues transaccions s'esperen mútuament. El SGBD el detecta amb un graf d'espera i avorta una de les dues (la víctima). Es pot prevenir amb un ordre fix d'accés als recursos i temps d'espera.",
        ],
      },
    ],
  },
  "b3-t5": {
    idea: "Triar bé l'estructura de dades i l'algorisme determina el rendiment. Cal conèixer les estructures bàsiques i les seves operacions, l'organització de fitxers, la complexitat en notació O gran, les grans estratègies algorítmiques i els algorismes d'ordenació i cerca.",
    parts: [
      {
        points: [
          "Array: accés per índex en O(1), mida fixa, inserció al mig en O(n). Llista enllaçada: inserció i esborrat en O(1) si ja tens el node, però accés seqüencial en O(n).",
          "Pila (LIFO: push i pop) i cua (FIFO: encuar i desencuar). Cua de prioritat, implementada amb un heap: inserció i extracció en O(log n).",
          "Taula hash: inserció i cerca en O(1) de mitjana. Col·lisions resoltes per encadenament o per adreçament obert. Factor de càrrega.",
          "Arbres: binaris de cerca (cerca en O(log n) si estan equilibrats; AVL i vermell-negre s'equilibren sols), arbres B i B+ (bases de dades i sistemes de fitxers) i tries (prefixos).",
          "Grafs: dirigits o no dirigits, ponderats o no. Representació amb matriu o llista d'adjacència. Recorreguts en amplada (BFS, amb una cua) i en profunditat (DFS, amb una pila o recursivitat).",
        ],
      },
      {
        points: [
          "Seqüencial: els registres es llegeixen en ordre. És eficient per processar-los tots, però cercar-ne un costa O(n).",
          "Seqüencial indexat (ISAM): fitxer ordenat més un índex que permet accés directe aproximat, amb una àrea de desbordament.",
          "Directe o aleatori (hash): una funció de dispersió calcula l'adreça a partir de la clau. Accés molt ràpid per clau exacta, però no serveix per a rangs.",
          "Índexs densos (una entrada per registre) i dispersos (una entrada per bloc). Índexs primaris i secundaris.",
        ],
      },
      {
        points: [
          "Notació O gran: fita superior del creixement del cost quan n creix. Ω és la fita inferior i Θ la fita ajustada.",
          "Ordres de menor a major: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2^n) < O(n!).",
          "Es considera el pitjor cas, el cas mitjà i el millor cas. Complexitat espacial: la memòria addicional que es necessita.",
          "Teorema mestre per a recurrències de divideix i venceràs: per exemple, T(n) = 2T(n/2) + O(n) dona O(n log n).",
        ],
      },
      {
        points: [
          "Divideix i venceràs: partir el problema en subproblemes independents, resoldre'ls i combinar-los (mergesort, quicksort, cerca binària).",
          "Algorismes voraços: triar en cada pas l'opció localment òptima (Dijkstra, Kruskal i Prim per a arbres d'expansió mínima, Huffman). Només és òptim per a alguns problemes.",
          "Programació dinàmica: subproblemes que se solapen, resolts una sola vegada i desats (memoització o taula). Exemples: Fibonacci, la motxilla 0/1 i la distància d'edició.",
          "Tornada enrere (backtracking): explorar l'espai de solucions i desfer quan un camí no és viable (N reines, sudoku). Ramificació i poda: hi afegeix fites per podar.",
        ],
      },
      {
        points: [
          "Ordenacions O(n²): bombolla, selecció i inserció (bona per a dades gairebé ordenades i per a volums petits).",
          "O(n log n): mergesort (estable, necessita memòria addicional O(n)), heapsort (in situ, no estable) i quicksort (O(n log n) de mitjana però O(n²) en el pitjor cas, in situ, no estable).",
          "Sense comparacions: comptatge (counting sort), radix i cubetes (bucket), en temps lineal amb certes condicions.",
          "Estabilitat: un algorisme és estable si conserva l'ordre relatiu dels elements iguals. Importa quan s'ordena per diverses claus.",
          "Cerca: seqüencial O(n), binària O(log n) (requereix dades ordenades), per hash O(1) de mitjana i per interpolació. Casos límit: vector buit, un sol element, duplicats i dades ja ordenades o invertides.",
        ],
      },
    ],
  },
  "b3-t6": {
    idea: "Construir programari de manera repetible: entorns i dependències controlades, control de versions amb branques i revisió, cadenes de CI/CD automatitzades, infraestructura com a codi i una cultura DevOps que mesura i millora. També cal documentar i formar.",
    parts: [
      {
        points: [
          "Entorns: desenvolupament, integració, preproducció (rèplica de producció) i producció. Cal que siguin al més semblants possible (paritat).",
          "Eines de construcció i gestors de dependències: Maven i Gradle (Java), npm (JavaScript), pip o Poetry (Python), NuGet i dotnet (.NET).",
          "Versionat semàntic: MAJOR.MINOR.PATCH (canvi incompatible, nova funcionalitat compatible, correcció). Fitxers de bloqueig (lockfiles) per fixar versions exactes.",
          "Artefactes: el resultat de la construcció (JAR, paquets, imatges de contenidor), desats en un repositori d'artefactes (Nexus, Artifactory) i que no s'han de tornar a construir per a cada entorn.",
        ],
      },
      {
        points: [
          "Git: distribuït, amb commits, branques, fusions (merge) i reorganització (rebase). Altres: Subversion (centralitzat).",
          "Estratègies de branques: GitFlow (branques main, develop, feature, release i hotfix), GitHub Flow (main i branques de funcionalitat curtes) i trunk-based development (integració freqüent a la branca principal, amb feature flags).",
          "Revisió de codi amb pull o merge requests: almenys un revisor, comprovacions automàtiques obligatòries i branques protegides.",
          "Etiquetes (tags) per a cada versió alliberada. Bones pràctiques: commits petits amb missatges clars i no pujar mai secrets al repositori.",
        ],
      },
      {
        points: [
          "Integració contínua (CI): cada canvi activa la construcció i les proves automàtiques. Els errors es detecten aviat.",
          "Etapes típiques d'una cadena (pipeline): compilar, proves unitàries, anàlisi estàtica de qualitat i seguretat (SonarQube, SAST), proves d'integració, empaquetar, publicar l'artefacte i desplegar.",
          "Lliurament continu (CD): l'artefacte sempre està a punt per desplegar, amb una aprovació manual. Desplegament continu: va a producció automàticament.",
          "Eines: Jenkins, GitLab CI, GitHub Actions i Azure DevOps. Estratègies de desplegament: blue-green, canari i rolling.",
        ],
      },
      {
        points: [
          "Infraestructura com a codi (IaC): definir servidors, xarxes i serveis en fitxers versionats. Declaratiu (Terraform, CloudFormation) o imperatiu.",
          "Gestió de configuració: Ansible (sense agent, amb fitxers playbook en YAML), Puppet i Chef. Idempotència: aplicar-la diverses vegades dona el mateix resultat.",
          "Infraestructura immutable: no es modifica cap servidor en marxa; es substitueix per una versió nova.",
          "GitOps: el repositori Git és la font de veritat i un agent (Argo CD, Flux) sincronitza el clúster amb el repositori.",
        ],
      },
      {
        points: [
          "Principis DevOps (model CALMS): cultura, automatització, lean, mesura i compartir.",
          "Observabilitat: mètriques, registres i traces; alertes basades en objectius de nivell de servei (SLO) i pressupostos d'error (SRE).",
          "Automatització de tasques repetitives (toil) i guies d'actuació (runbooks).",
          "Retroalimentació ràpida i cultura sense culpables (blameless postmortems).",
        ],
      },
      {
        points: [
          "Documentació tècnica: arquitectura (model C4), registres de decisions d'arquitectura (ADR), API (OpenAPI) i guia d'instal·lació i operació.",
          "Documentació d'usuari: manual d'usuari, ajuda en línia i preguntes freqüents. Ha de ser accessible i estar actualitzada.",
          "Docs as code: documentació en Markdown dins del repositori, generada i publicada a la cadena de CI.",
          "Formació: pla segons els perfils (usuaris finals, administradors, suport), formació de formadors i materials reutilitzables. Forma part de la implantació (Métrica v3, procés IAS).",
        ],
      },
    ],
  },
  "b3-t7": {
    idea: "Les proves demostren la presència d'errors, no la seva absència. Cal una estratègia: pla, casos i dades, nivells (de la prova unitària a l'acceptació), tècniques (caixa negra i caixa blanca), proves no funcionals, automatització i gestió de defectes.",
    parts: [
      {
        points: [
          "Pla de proves (ISO/IEC/IEEE 29119): abast, estratègia, nivells, entorns, criteris d'entrada i de sortida, rols i calendari.",
          "Cas de prova: identificador, precondicions, passos, dades d'entrada, resultat esperat i resultat obtingut.",
          "Dades de prova: sintètiques o anonimitzades. No s'han de fer servir dades personals reals de producció sense garanties (RGPD).",
          "Evidències i traçabilitat requisit ↔ prova per demostrar la cobertura. Set principis de l'ISTQB: les proves mostren la presència de defectes, les proves exhaustives són impossibles, cal provar aviat, els defectes s'agrupen, la paradoxa del pesticida, les proves depenen del context i l'absència d'errors és una fal·làcia.",
        ],
      },
      {
        points: [
          "Unitàries: un component aïllat, normalment les fa el desenvolupador (JUnit, NUnit, pytest).",
          "Integració: interfícies entre components. Pot ser incremental, de dalt a baix (amb stubs) o de baix a dalt (amb drivers), o tot alhora (big bang).",
          "Sistema: el sistema complet davant els requisits funcionals i no funcionals, en un entorn semblant a producció.",
          "Acceptació: l'usuari o el client valida que el sistema satisfà les seves necessitats (UAT, alfa i beta, acceptació operativa i contractual).",
          "Regressió: tornar a provar després d'un canvi per comprovar que no s'ha trencat res. És la candidata ideal per automatitzar.",
        ],
      },
      {
        points: [
          "Caixa negra (funcionals, sense mirar el codi): particions d'equivalència, valors límit, taules de decisió, transicions d'estat i proves per parelles (pairwise).",
          "Caixa blanca (estructurals, sobre el codi): cobertura de sentències, de decisions o branques, de condicions i de camins. La complexitat ciclomàtica de McCabe dona el nombre de camins independents.",
          "Caixa grisa: combina les dues. Proves exploratòries: l'aprenentatge, el disseny i l'execució es fan alhora.",
          "Proves basades en el risc: s'hi dedica més esforç allà on la probabilitat i l'impacte de fallada són més alts.",
        ],
      },
      {
        points: [
          "Rendiment: temps de resposta i throughput amb la càrrega esperada. Càrrega: el comportament amb la càrrega prevista i la màxima. Estrès: per sobre del límit, per trobar el punt de trencament i comprovar com es recupera. Durada (soak): càrrega sostinguda per detectar fuites. Pics (spike).",
          "Eines de rendiment: JMeter, Gatling, k6 i Locust.",
          "Seguretat: anàlisi de vulnerabilitats, proves de penetració, SAST, DAST i guies OWASP (Top 10, ASVS).",
          "Usabilitat (amb usuaris reals, tasques i mètriques) i accessibilitat (WCAG; automàtica i manual, amb lectors de pantalla).",
        ],
      },
      {
        points: [
          "Dobles de prova: dummy (no s'usa), stub (respostes fixes), spy (registra les crides), mock (verifica expectatives) i fake (implementació simplificada, com una base de dades en memòria).",
          "Automatització: piràmide de proves, amb moltes proves unitàries, menys d'integració i poques d'extrem a extrem (de punta a punta, amb Selenium o Playwright). Proves a la cadena de CI.",
          "TDD: escriure primer la prova, que falla (vermell), fer-la passar (verd) i refactoritzar. BDD: escenaris en llenguatge de negoci (Cucumber, amb Gherkin).",
          "Cobertura: percentatge de codi executat per les proves. Una cobertura alta no garanteix qualitat; les proves de mutació la mesuren millor.",
          "Gestió de defectes: registrar, classificar per severitat (impacte) i prioritat (urgència), assignar, corregir, verificar i tancar. Eines: Jira, Redmine o Mantis.",
        ],
      },
    ],
  },
  "b3-t8": {
    idea: "Posar un sistema en producció amb el mínim risc (estratègies d'implantació, acceptació, migració de dades, marxa enrere) i mantenir-lo durant tota la vida útil amb els quatre tipus de manteniment.",
    parts: [
      {
        points: [
          "Directa (big bang): s'atura el sistema antic i s'engega el nou. És ràpida i barata, però té el risc més alt.",
          "En paral·lel: els dos sistemes funcionen alhora fins que es confia en el nou. És segura, però costosa i duplica la feina.",
          "Pilot: s'implanta primer en una unitat o un territori i després s'estén.",
          "Per fases o gradual: per mòduls o funcionalitats. Equivalents tècnics: desplegament canari, blue-green i feature flags.",
        ],
      },
      {
        points: [
          "Preparació: pla d'implantació, entorn de producció a punt (maquinari, xarxa, llicències, seguretat), formació i comunicació.",
          "Recepció: verificar que el que s'ha lliurat és complet (codi, documentació, artefactes) i que correspon a la versió acordada.",
          "Instal·lació segons procediments documentats i provats, amb llista de comprovació (checklist).",
          "Proves d'implantació i acceptació: el sistema funciona a l'entorn real i l'usuari el dona per bo amb una acta d'acceptació. Métrica v3: procés IAS (implantació i acceptació del sistema).",
        ],
      },
      {
        points: [
          "Migració: traslladar les dades del sistema antic al nou. Conversió: transformar formats, codis i estructures.",
          "Passos: inventari i perfilat de les dades, neteja, mapatge de camps, scripts o eines ETL, càrregues de prova i càrrega definitiva.",
          "Reconciliació: comprovar que no s'ha perdut ni duplicat res (recomptes, sumes de control, mostres validades per l'usuari).",
          "Pla de congelació (freeze) de dades i finestra de migració, amb punts de decisió per continuar o no (go/no-go).",
        ],
      },
      {
        points: [
          "Marxa enrere (rollback): tornar a la versió anterior si la nova falla. S'ha de preparar i provar abans: còpies de seguretat, scripts de reversió i compatibilitat de l'esquema de dades.",
          "Criteris objectius per decidir la marxa enrere: errors crítics, rendiment inacceptable o integritat de dades compromesa.",
          "Pla de contingència: com es continua donant servei si alguna cosa va malament (procediment manual, sistema antic).",
          "Comunicació: informar els usuaris de la finestra de canvi, de les incidències conegudes i dels canals de suport. Suport reforçat els primers dies (hypercare).",
        ],
      },
      {
        points: [
          "Revisar si s'han assolit els objectius i els beneficis previstos i si s'han complert el pressupost i el termini.",
          "Mesurar la satisfacció de l'usuari i el rendiment real davant els requisits.",
          "Recollir lliçons apreses per a futurs projectes.",
          "Decidir les accions de millora i fer el traspàs formal del projecte a l'equip de manteniment.",
        ],
      },
      {
        points: [
          "Correctiu: corregir errors detectats en producció.",
          "Adaptatiu: adaptar el sistema a canvis de l'entorn (normativa nova, nou sistema operatiu o navegador, nova versió d'una plataforma).",
          "Perfectiu: millorar o afegir funcionalitats que demanen els usuaris, o millorar el rendiment. També s'anomena evolutiu.",
          "Preventiu: millorar la mantenibilitat per evitar problemes futurs (refactorització, actualització de dependències, reduir el deute tècnic).",
          "Norma ISO/IEC 14764. Métrica v3, procés MSI. Lleis de Lehman: un sistema que es fa servir ha de canviar contínuament, i la seva complexitat augmenta si no s'hi treballa.",
        ],
      },
    ],
  },
  "b3-t9": {
    idea: "L'orientació a objectes modela el sistema com objectes que col·laboren. Cal dominar-ne els conceptes, els principis de disseny (SOLID), el Procés Unificat, els diagrames UML i els patrons de disseny de la «Gang of Four».",
    parts: [
      {
        points: [
          "Classe: plantilla amb atributs i mètodes. Objecte: instància amb identitat, estat i comportament.",
          "Encapsulació: amagar l'estat intern i exposar una interfície (modificadors private, protected i public).",
          "Herència: una subclasse reutilitza i especialitza una superclasse (relació «és un»). Classes abstractes i interfícies.",
          "Polimorfisme: un mateix missatge provoca comportaments diferents segons l'objecte. Pot ser de sobreescriptura (dinàmic) o de sobrecàrrega (estàtic).",
          "Composició (relació «té un», amb cicle de vida lligat) i agregació (més feble). Principi: preferir la composició a l'herència.",
        ],
      },
      {
        points: [
          "S, responsabilitat única: una classe només hauria de tenir un motiu per canviar.",
          "O, obert-tancat: obert a l'extensió i tancat a la modificació.",
          "L, substitució de Liskov: una subclasse ha de poder substituir la superclasse sense trencar el programa.",
          "I, segregació d'interfícies: és millor tenir moltes interfícies específiques que una de general.",
          "D, inversió de dependències: dependre d'abstraccions, no de concrecions. Es concreta amb la injecció de dependències.",
          "Altres principis: alta cohesió i baix acoblament, llei de Demeter, DRY, KISS, YAGNI i els patrons GRASP (expert en informació, creador, controlador).",
        ],
      },
      {
        points: [
          "Procés Unificat (UP, i la seva variant comercial RUP): dirigit per casos d'ús, centrat en l'arquitectura, iteratiu i incremental.",
          "Quatre fases: inici (abast i viabilitat), elaboració (arquitectura base i riscos principals), construcció (desenvolupar la major part del sistema) i transició (lliurament als usuaris). Cada fase acaba amb una fita.",
          "Disciplines: modelatge de negoci, requisits, anàlisi i disseny, implementació, proves i desplegament; i de suport: gestió de configuració i canvis, gestió del projecte i entorn.",
          "Les disciplines es repeteixen en cada iteració amb una intensitat diferent segons la fase (diagrama de les balenes).",
        ],
      },
      {
        points: [
          "UML 2.5 (OMG), 14 diagrames. Estructurals: classes, objectes, components, desplegament, paquets, estructura composta i perfils. De comportament: casos d'ús, activitat i màquina d'estats. D'interacció: seqüència, comunicació, visió general d'interacció i temps.",
          "Casos d'ús: actors, casos d'ús, frontera del sistema i relacions include, extend i generalització.",
          "Classes: atributs, operacions, visibilitat (+ pública, − privada, # protegida, ~ de paquet), associació amb multiplicitat, agregació (rombe buit), composició (rombe ple), herència (fletxa amb triangle) i dependència.",
          "Seqüència: línies de vida, missatges síncrons i asíncrons, respostes i fragments combinats (alt, opt, loop). Activitat: fluxos, decisions, bifurcacions i carrils. Estats: estats, transicions, esdeveniments i guardes.",
          "Components (peces de programari i interfícies) i desplegament (nodes físics i artefactes).",
        ],
      },
      {
        points: [
          "Patrons de la «Gang of Four» (1994), 23 en tres grups.",
          "Creacionals: Singleton (una sola instància), Factory Method, Abstract Factory, Builder (construcció pas a pas) i Prototype (clonar).",
          "Estructurals: Adapter (adaptar interfícies), Bridge, Composite (arbres de part-tot), Decorator (afegir responsabilitats dinàmicament), Facade (interfície simplificada), Flyweight i Proxy (intermediari).",
          "De comportament: Observer (notificar canvis a subscriptors), Strategy (algorismes intercanviables), Command, Iterator, State, Template Method, Chain of Responsibility, Mediator, Memento, Visitor i Interpreter.",
          "Altres patrons habituals: MVC, Repository, DAO, Dependency Injection i patrons d'integració empresarial.",
        ],
      },
    ],
  },
  "b3-t10": {
    idea: "La plataforma empresarial Java, ara Jakarta EE sota la Fundació Eclipse: la JVM i els contenidors, les especificacions clau (Servlet, REST, CDI, JPA, missatgeria, seguretat) i com s'empaqueta i es desplega en servidors d'aplicacions. Spring és l'alternativa popular.",
    parts: [
      {
        points: [
          "JVM: executa bytecode, té compilació JIT (HotSpot) i recollidor d'escombraries (G1, ZGC). JDK = JRE + eines. Versions LTS: 17, 21 i 25.",
          "Java EE va passar d'Oracle a la Fundació Eclipse el 2017 i es va rebatejar Jakarta EE. A partir de Jakarta EE 9, els paquets passen de javax.* a jakarta.*. Versions recents: 10 (2022) i 11 (2025).",
          "Arquitectura multicapa: client, capa web, capa de negoci i sistemes d'informació empresarial (bases de dades, sistemes heretats).",
          "Contenidor: entorn que gestiona el cicle de vida dels components i hi proporciona serveis (transaccions, seguretat, injecció, concurrència). Contenidor web (servlets) i contenidor d'EJB.",
          "Perfils: Platform (complet), Web Profile i Core Profile (microserveis). MicroProfile complementa amb salut, mètriques, configuració i tolerància a fallades.",
        ],
      },
      {
        points: [
          "Servlet: classe que atén peticions HTTP (doGet, doPost) amb cicle de vida init, service i destroy. Filtres i escoltadors (listeners). Faces (JSF) i Pages (JSP) per a la vista.",
          "Jakarta REST (JAX-RS): anotacions @Path, @GET, @POST, @Produces i @Consumes per crear API REST. JSON-P i JSON-B per processar i vincular JSON.",
          "CDI (injecció de contextos i dependències): @Inject, àmbits (@RequestScoped, @SessionScoped, @ApplicationScoped), productors, interceptors i esdeveniments.",
          "Bean Validation: restriccions per anotacions (@NotNull, @Size, @Email) que s'apliquen a JPA, REST i Faces.",
          "Configuració: anotacions o descriptors XML (web.xml). MicroProfile Config per a la configuració externa.",
        ],
      },
      {
        points: [
          "JPA (Jakarta Persistence): ORM estàndard. Implementacions: Hibernate i EclipseLink.",
          "Entitats: @Entity, @Id, @GeneratedValue, @Column, i relacions @OneToMany, @ManyToOne i @ManyToMany, amb càrrega peresosa (LAZY) o immediata (EAGER).",
          "EntityManager: persist, find, merge i remove. Context de persistència. Estats d'una entitat: nova, gestionada, separada i eliminada.",
          "Consultes: JPQL (sobre entitats), Criteria API (tipada) i SQL natiu. Atenció al problema N+1.",
          "Transaccions: JTA i @Transactional (REQUIRED, REQUIRES_NEW, entre altres), declaratives i gestionades pel contenidor.",
        ],
      },
      {
        points: [
          "Jakarta Messaging (JMS): missatgeria asíncrona punt a punt (cues) o de publicació-subscripció (temes). Message-driven beans per consumir-los.",
          "Concurrency: ManagedExecutorService i tasques gestionades pel contenidor (no s'han de crear fils a mà). Batch per a processos per lots.",
          "Integració: connectors JCA, serveis web SOAP (JAX-WS), clients REST i brokers com ActiveMQ o Kafka.",
          "EJB: components de negoci sense estat (stateless), amb estat (stateful) i singleton. Avui CDI n'assumeix gran part del paper.",
        ],
      },
      {
        points: [
          "Jakarta Security: autenticació (formulari, bàsica, OpenID Connect), magatzems d'identitats i API SecurityContext.",
          "Autorització declarativa amb rols: @RolesAllowed, @PermitAll i restriccions de seguretat definides al web.xml.",
          "Altres capes: TLS al servidor, gestió de sessions, protecció contra CSRF i Spring Security com a alternativa en l'ecosistema Spring.",
          "Integració amb directoris (LDAP) i proveïdors d'identitat (SAML, Keycloak).",
        ],
      },
      {
        points: [
          "Empaquetat: JAR (biblioteca o aplicació), WAR (aplicació web, amb WEB-INF) i EAR (aplicació empresarial amb diversos mòduls).",
          "Servidors d'aplicacions complets: WildFly i JBoss EAP, GlassFish i Payara, Open Liberty i WebSphere, WebLogic. Contenidors només web: Tomcat i Jetty.",
          "Eines: Maven i Gradle (construcció), IDE (IntelliJ, Eclipse, VS Code), JUnit i Mockito (proves) i Arquillian (proves dins del contenidor).",
          "Alternatives modernes: Spring Boot, Quarkus i Micronaut, amb el servidor integrat dins d'un JAR executable i pensades per a contenidors.",
        ],
      },
    ],
  },
  "b3-t11": {
    idea: "La plataforma .NET de Microsoft: el CLR com a entorn d'execució, C# i les biblioteques, ASP.NET Core per a web i API, Entity Framework Core per a dades, i la configuració, el desplegament i la seguretat. Avui .NET és multiplataforma i de codi obert.",
    parts: [
      {
        points: [
          "CLR (Common Language Runtime): executa el codi gestionat, amb compilació JIT, recollidor d'escombraries, seguretat de tipus i gestió d'excepcions.",
          "Els compiladors generen CIL (llenguatge intermedi), que el JIT converteix en codi natiu. També hi ha compilació anticipada (Native AOT).",
          "Assembly: unitat de desplegament (.dll o .exe) amb el codi CIL, les metadades i el manifest. Els paquets es distribueixen per NuGet.",
          "Sistema de tipus comú (CTS): tipus de valor (struct, a la pila) i tipus de referència (class, al heap). Boxing i unboxing.",
          "Recollidor d'escombraries generacional (generacions 0, 1 i 2). La interfície IDisposable i la instrucció using alliberen els recursos no gestionats.",
          "Evolució: .NET Framework (només Windows) → .NET Core → .NET 5 i posteriors (unificat). Versions LTS: .NET 8 i .NET 10.",
        ],
      },
      {
        points: [
          "C#: orientat a objectes amb trets funcionals. Propietats, delegats i esdeveniments, expressions lambda, genèrics, records, coincidència de patrons (pattern matching) i tipus que admeten null.",
          "LINQ: consultes integrades al llenguatge sobre col·leccions, bases de dades o XML, amb execució diferida.",
          "Biblioteca de classes base (BCL): col·leccions, E/S, xarxa, JSON (System.Text.Json) i criptografia.",
          "Model asíncron: async i await sobre Task, que alliberen el fil mentre esperen operacions d'E/S. Task Parallel Library per a paral·lelisme.",
          "Altres llenguatges de .NET: F# (funcional) i Visual Basic .NET.",
        ],
      },
      {
        points: [
          "ASP.NET Core: framework web multiplataforma amb el servidor Kestrel, que es pot posar darrere d'un proxy invers (IIS, Nginx).",
          "Cadena de middleware: cada component processa la petició i la passa al següent (autenticació, enrutament, gestió d'errors, fitxers estàtics). L'ordre importa.",
          "Injecció de dependències integrada, amb tres cicles de vida: Transient (cada vegada), Scoped (per petició) i Singleton (per aplicació).",
          "API: controladors amb [ApiController] o Minimal APIs, documentades amb OpenAPI. Interfícies: MVC, Razor Pages i Blazor (components en C#, al servidor o amb WebAssembly). SignalR per a temps real.",
        ],
      },
      {
        points: [
          "Entity Framework Core: ORM de .NET. DbContext (unitat de treball) i DbSet (taules).",
          "Enfocaments: primer el codi (code first, amb migracions que generen l'esquema) o primer la base de dades (database first, amb scaffolding).",
          "Consultes LINQ traduïdes a SQL, seguiment de canvis i SaveChanges. Càrrega immediata (Include), explícita o peresosa.",
          "Proveïdors: SQL Server, PostgreSQL, MySQL, SQLite, Oracle i Cosmos DB. Alternatives: Dapper (micro-ORM) i ADO.NET directe.",
        ],
      },
      {
        points: [
          "Configuració: appsettings.json per entorn, variables d'entorn, secrets d'usuari i Azure Key Vault. Patró Options per a configuració tipada.",
          "Proves: xUnit, NUnit i MSTest, amb Moq o NSubstitute per als dobles; WebApplicationFactory per a proves d'integració.",
          "Observabilitat: ILogger amb registre estructurat (Serilog), comprovacions de salut (health checks), mètriques i traces amb OpenTelemetry.",
          "Desplegament: dependent del framework o autònom (self-contained), en contenidors, IIS, Linux o Azure App Service. Cadenes de CI/CD amb la CLI dotnet.",
        ],
      },
      {
        points: [
          "ASP.NET Core Identity: gestió d'usuaris, contrasenyes, rols i autenticació de dos factors.",
          "Autenticació: galetes (cookies), JWT Bearer per a API i OpenID Connect o OAuth 2.0 amb proveïdors externs (Entra ID, abans Azure AD).",
          "Autorització: per rols, per claims i per polítiques ([Authorize(Policy = …)]), i basada en recursos.",
          "API Data Protection per xifrar dades i galetes; HTTPS i HSTS; protecció antifalsificació (CSRF); secrets fora del codi.",
        ],
      },
    ],
  },
  "b3-t12": {
    idea: "Aplicacions web de punta a punta: el cicle de petició i resposta, el front-end (HTML, CSS, JavaScript i frameworks), el servidor (sessions, estat, plantilles), els serveis i formats d'interoperabilitat, la seguretat (TLS, CORS, galetes, OWASP) i el disseny adaptable i multilingüe.",
    parts: [
      {
        points: [
          "Cicle: URL → resolució DNS → connexió TCP i encaixada TLS → petició HTTP (mètode, capçaleres, cos) → servidor → resposta (codi d'estat, capçaleres, cos) → el navegador analitza, renderitza i executa scripts.",
          "HTTP no té estat. Versions: HTTP/1.1 (connexions persistents), HTTP/2 (multiplexació binària i compressió de capçaleres) i HTTP/3 (sobre QUIC, amb UDP).",
          "Memòria cau: capçaleres Cache-Control, ETag i Last-Modified, a més de CDN i proxies invers.",
          "Arquitectures: aplicació multipàgina renderitzada al servidor (MPA), aplicació d'una sola pàgina (SPA), renderitzat al servidor amb hidratació (SSR) i webs estàtiques (JAMstack). Aplicacions web progressives (PWA), amb service workers per funcionar sense connexió.",
        ],
      },
      {
        points: [
          "HTML: estructura i semàntica. CSS: presentació, amb la cascada, l'especificitat, el model de caixa, flexbox, grid i media queries.",
          "JavaScript i el DOM: manipular el document i gestionar esdeveniments. Fetch API per a crides asíncrones.",
          "Frameworks: React (biblioteca de components amb DOM virtual), Angular (framework complet amb TypeScript), Vue i Svelte. Gestió de l'estat, enrutament al client i eines de construcció (Vite, webpack).",
          "Rendiment: Core Web Vitals (LCP, INP, CLS), càrrega diferida (lazy loading) i minimització de recursos.",
        ],
      },
      {
        points: [
          "El servidor processa la lògica, accedeix a les dades i genera la resposta (HTML o JSON). Tecnologies: Java, .NET, Node.js, Python (Django, FastAPI) i PHP.",
          "Sessions: identificador en una galeta i estat al servidor (en memòria o en un magatzem compartit). Alternativa sense estat: tokens (JWT).",
          "Plantilles al servidor: Thymeleaf, Razor, Jinja, Twig o JSP. Separen la vista de la lògica i escapen la sortida per defecte.",
          "Gestió d'estat: millor sense estat al servidor, per poder escalar horitzontalment.",
        ],
      },
      {
        points: [
          "REST amb JSON per a la majoria d'API noves. SOAP amb XML i WSDL per a intercanvis formals i signats (com SCSP a l'Administració).",
          "OpenAPI (abans Swagger): especificació en YAML o JSON que descriu una API REST i permet generar documentació, clients i proves.",
          "Altres: GraphQL (el client demana exactament els camps que vol), gRPC (binari, amb Protocol Buffers i HTTP/2) i webhooks.",
          "Interoperabilitat a l'Administració: ENI, NTI, catàleg d'estàndards i reutilització de serveis comuns.",
        ],
      },
      {
        points: [
          "TLS: xifratge, integritat i autenticació del servidor amb certificats. Fer servir TLS 1.2 o 1.3, amb HSTS per forçar HTTPS.",
          "CORS: el servidor indica amb capçaleres (Access-Control-Allow-Origin) quins altres orígens poden cridar-lo. Les peticions no simples porten una consulta prèvia (preflight, OPTIONS).",
          "Galetes segures: Secure (només per HTTPS), HttpOnly (inaccessible per JavaScript) i SameSite (Strict, Lax o None) contra el CSRF.",
          "OWASP Top 10 (2021): control d'accés trencat, errors criptogràfics, injecció (inclou XSS), disseny insegur, mala configuració, components vulnerables, errors d'autenticació, errors d'integritat de programari i dades, errors de registre i monitoratge, i SSRF.",
        ],
      },
      {
        points: [
          "Disseny adaptable (responsive): la mateixa web s'adapta a qualsevol pantalla amb graelles flexibles, imatges fluides i media queries. Enfocament mobile first.",
          "Internacionalització (i18n): preparar l'aplicació perquè admeti diverses llengües (textos externalitzats, Unicode o UTF-8, formats de data, número i moneda, direcció del text).",
          "Localització (l10n): adaptar-la a una llengua i regió concretes (traducció i convencions locals). A l'Administració, l'ús de les llengües cooficials.",
          "Negociació d'idioma amb la capçalera Accept-Language i l'atribut lang a l'HTML, que també afecta l'accessibilitat.",
        ],
      },
    ],
  },
  "b3-t13": {
    idea: "La qualitat del programari es defineix i es mesura: models de qualitat (ISO/IEC 25010) amb les seves característiques, mètriques de producte, procés i projecte, complexitat i deute tècnic, i activitats de revisió i millora de processos (CMMI, ISO 15504 i 33000).",
    parts: [
      {
        points: [
          "Adequació funcional: completesa, correcció i pertinença de les funcions.",
          "Fiabilitat: maduresa, disponibilitat, tolerància a fallades i capacitat de recuperació. Mètriques MTBF i MTTR.",
          "Rendiment o eficiència: comportament temporal, ús de recursos i capacitat.",
          "Usabilitat (a la versió de 2023, «capacitat d'interacció»): aprenentatge, operabilitat, protecció contra errors de l'usuari, estètica i accessibilitat (inclusivitat).",
          "Seguretat: confidencialitat, integritat, no-repudi, responsabilitat i autenticitat (i resistència, a la versió de 2023).",
        ],
      },
      {
        points: [
          "Mantenibilitat: modularitat, reusabilitat, analitzabilitat, modificabilitat i provabilitat.",
          "Portabilitat: adaptabilitat, instal·labilitat i substituïbilitat.",
          "Compatibilitat: coexistència i interoperabilitat.",
          "Flexibilitat: característica nova de la versió de 2023 (escalabilitat i adaptabilitat), juntament amb la seguretat física o protecció (safety).",
        ],
      },
      {
        points: [
          "Família SQuaRE (ISO/IEC 25000): requisits i avaluació de la qualitat del producte de programari.",
          "ISO/IEC 25010:2011 té vuit característiques de qualitat del producte. La revisió de 2023 en té nou i en reanomena algunes.",
          "Qualitat en ús (ISO/IEC 25019 a la versió nova): l'efecte del producte quan s'usa en un context real. Eficàcia, eficiència, satisfacció, lliure de risc i cobertura del context.",
          "Predecessora: ISO/IEC 9126. Altres models: McCall i Boehm.",
        ],
      },
      {
        points: [
          "Mètriques de producte: mida (línies de codi, punts de funció), complexitat, acoblament i cohesió, densitat de defectes.",
          "Mètriques de procés: eficàcia en la detecció de defectes, temps de cicle i esforç de correcció.",
          "Mètriques de projecte: desviacions de cost i termini, productivitat i velocitat.",
          "Metodologia GQM (objectiu, pregunta, mètrica): es parteix dels objectius per decidir què es mesura.",
        ],
      },
      {
        points: [
          "Complexitat ciclomàtica (McCabe): V(G) = arestes − nodes + 2, o bé el nombre de decisions + 1. Per sobre de 10 se sol considerar un mòdul massa complex.",
          "Altres mètriques: complexitat cognitiva, mètriques de Halstead i índex de mantenibilitat.",
          "Deute tècnic: el cost futur de les dreceres d'avui (codi duplicat, manca de proves, dissenys pobres). Es mesura amb eines com SonarQube.",
          "Cobertura de proves: línies i branques executades. És un indicador necessari però no suficient.",
          "Mètriques de defectes: densitat (defectes per KLOC o per punt de funció) i defectes que s'escapen a producció.",
        ],
      },
      {
        points: [
          "Revisions: informals, guiades (walkthrough, l'autor presenta), revisions tècniques i inspeccions de Fagan (formals, amb rols com moderador, lector i registrador, i amb mètriques).",
          "Anàlisi estàtica automàtica: linters i analitzadors de qualitat i seguretat a la cadena de CI.",
          "Millora de processos: CMMI amb cinc nivells de maduresa (inicial, gestionat, definit, gestionat quantitativament i en optimització); ISO/IEC 15504 o SPICE, substituïda per la família ISO/IEC 33000.",
          "ISO 9001 (sistema de gestió de la qualitat) i cicle PDCA. Pla de garantia de qualitat (Métrica v3, interfície CAL).",
        ],
      },
    ],
  },
  "b3-t14": {
    idea: "Serveis digitals per a tothom: disseny universal, WCAG i els seus quatre principis, tècniques concretes (teclat, focus, contrast, formularis), usabilitat i experiència d'usuari, recerca amb usuaris i la normativa pública (RD 1112/2018 i la Guia de comunicació digital de l'AGE).",
    parts: [
      {
        points: [
          "Disseny universal o per a totes les persones: dissenyar productes i entorns que pugui fer servir tothom, en la mesura més gran possible, sense necessitat d'adaptacions.",
          "Set principis del disseny universal: ús equitatiu, flexibilitat, ús simple i intuïtiu, informació perceptible, tolerància a l'error, poc esforç físic i mida i espai adequats.",
          "Accessibilitat des de l'inici: és més barat i eficaç que corregir-la al final. Inclou requisits, disseny, desenvolupament i proves amb usuaris diversos.",
          "Afecta persones amb discapacitat (visual, auditiva, motora, cognitiva), gent gran i situacions temporals (braç trencat, sol directe, connexió lenta).",
        ],
      },
      {
        points: [
          "WCAG (W3C, iniciativa WAI): versió 2.1 (2018), base de la norma europea, i versió 2.2 (2023). Tres nivells de conformitat: A, AA (l'exigit) i AAA.",
          "Perceptible: alternatives textuals per a imatges, subtítols i transcripcions, contingut adaptable i distingible (contrast, mida del text).",
          "Operable: tot accessible amb teclat, temps suficient, sense contingut que provoqui convulsions, navegable i amb modalitats d'entrada diverses.",
          "Comprensible: text llegible, funcionament previsible i ajuda per evitar i corregir errors.",
          "Robust: compatible amb les tecnologies d'assistència actuals i futures (HTML vàlid, nom, rol i valor dels components).",
        ],
      },
      {
        points: [
          "Teclat: tota funció s'ha de poder fer amb el teclat, sense trampes de focus i amb un ordre lògic de tabulació. Enllaç per saltar al contingut principal.",
          "Focus visible i amb prou contrast (WCAG 2.2 hi afegeix que no quedi tapat).",
          "Semàntica: elements HTML correctes (encapçalaments, llistes, botons, landmarks) i ARIA només quan l'HTML no n'hi ha prou («la millor ARIA és no fer-ne servir»).",
          "Contrast: mínim de 4,5:1 per al text normal i de 3:1 per al text gran i per als components no textuals (nivell AA). La informació no ha de dependre només del color.",
          "Multimèdia: subtítols, audiodescripció i transcripcions. Formularis: etiquetes associades, instruccions, missatges d'error clars i identificació del propòsit dels camps.",
        ],
      },
      {
        points: [
          "Usabilitat (ISO 9241-11): grau en què un producte permet a uns usuaris concrets assolir uns objectius amb eficàcia, eficiència i satisfacció en un context d'ús determinat.",
          "Deu heurístiques de Nielsen: visibilitat de l'estat del sistema, correspondència amb el món real, control i llibertat de l'usuari, coherència i estàndards, prevenció d'errors, reconeixement millor que record, flexibilitat i eficiència, disseny estètic i minimalista, ajuda per reconèixer i recuperar-se dels errors, i ajuda i documentació.",
          "Arquitectura de la informació: organització, etiquetatge, navegació i cerca. Tècniques: classificació de targetes (card sorting) i tree testing.",
          "Experiència d'usuari (UX): l'experiència global abans, durant i després de l'ús. Inclou la usabilitat, l'accessibilitat, l'emoció i el valor.",
        ],
      },
      {
        points: [
          "Disseny centrat en l'usuari (ISO 9241-210): entendre el context, especificar requisits, produir solucions i avaluar-les, de manera iterativa.",
          "Recerca: entrevistes, enquestes, observació, perfils d'usuari (personas), mapes de viatge (customer journey) i analítica.",
          "Prototips de baixa i alta fidelitat (Figma, Penpot) per validar aviat i barat.",
          "Proves d'usabilitat: tasques reals amb usuaris representatius. Amb cinc usuaris es detecten la majoria dels problemes greus (Nielsen). Proves A/B en producció.",
        ],
      },
      {
        points: [
          "RD 1112/2018, sobre accessibilitat de llocs web i aplicacions mòbils del sector públic, transposa la Directiva (UE) 2016/2102.",
          "Requisits: complir la norma UNE-EN 301 549 (que equival a WCAG 2.1 nivell AA) i publicar una declaració d'accessibilitat (art. 15), actualitzada, amb el contingut no accessible i un mecanisme de comunicació.",
          "Queixes i reclamacions de la ciutadania, revisió periòdica i informes. L'Observatori d'Accessibilitat Web fa el seguiment.",
          "Guia de comunicació digital de l'Administració General de l'Estat: criteris d'identitat visual, accessibilitat, usabilitat, multilingüisme, xarxes socials i gestió de portals. Ha de publicar-se en les llengües cooficials quan correspongui.",
          "Altres normes: Llei general de drets de les persones amb discapacitat (RDL 1/2013) i Llei 11/2023 d'accessibilitat de determinats productes i serveis (Acta Europea d'Accessibilitat).",
        ],
        refs: [{ law: "accessibilitat", articles: ["2", "5", "6", "10", "15"] }],
      },
    ],
  },
  "b3-t15": {
    idea: "Explotar grans volums de dades: el procés de mineria (de la preparació a l'avaluació), les tècniques (classificació, regressió, agrupament, associació, anomalies), la relació amb OLAP i BI, les plataformes big data (Hadoop, Spark) i les bases de dades NoSQL amb els seus compromisos (CAP, BASE).",
    parts: [
      {
        points: [
          "Processos de referència: KDD (descobriment de coneixement en bases de dades: selecció, preprocessament, transformació, mineria i interpretació) i CRISP-DM (comprensió del negoci, comprensió de les dades, preparació, modelatge, avaluació i desplegament).",
          "Preparació, normalment el 60-80 % de la feina: neteja, valors absents, valors atípics (outliers), normalització o estandardització i codificació de variables categòriques.",
          "Enginyeria de característiques: crear, seleccionar i reduir variables (PCA).",
          "Entrenament i avaluació amb dades separades i validació creuada. Desplegament i monitoratge de la deriva de les dades (data drift).",
        ],
      },
      {
        points: [
          "Classificació (predir una classe): arbres de decisió (ID3, C4.5, CART), Naive Bayes, k veïns més propers (k-NN), SVM, random forest, gradient boosting i xarxes neuronals.",
          "Regressió (predir un valor continu): lineal, polinòmica i arbres de regressió.",
          "Agrupament (clustering, sense etiquetes): k-means, jeràrquic (dendrograma) i DBSCAN (per densitat).",
          "Associació: regles del tipus «si A llavors B» (cistella de la compra), amb l'algorisme Apriori i les mesures de suport, confiança i lift.",
          "Detecció d'anomalies: casos que es desvien del patró normal (frau, intrusions), amb mètodes estadístics, isolation forest o autocodificadors.",
        ],
      },
      {
        points: [
          "OLAP és anàlisi guiada per l'usuari sobre dades agregades i dimensionals (respon «què ha passat»).",
          "La mineria de dades descobreix patrons i fa prediccions automàticament (respon «per què» i «què passarà»).",
          "Totes dues formen part de la intel·ligència de negoci (BI) i normalment parteixen del mateix data warehouse o data lake.",
          "Analítica descriptiva, diagnòstica, predictiva i prescriptiva, de menys a més valor i complexitat.",
        ],
      },
      {
        points: [
          "Big data, les V: volum, velocitat i varietat, a les quals s'afegeixen veracitat i valor.",
          "Hadoop: HDFS (sistema de fitxers distribuït amb blocs replicats, 3 rèpliques per defecte, i arquitectura NameNode i DataNodes), YARN (gestió de recursos) i MapReduce (processament per lots en fases map, shuffle i reduce).",
          "Ecosistema: Hive (SQL sobre Hadoop), HBase (NoSQL columnar), Pig, Sqoop, Flume, Oozie i ZooKeeper.",
          "Apache Spark: processament en memòria, molt més ràpid que MapReduce. Té RDD i DataFrames, Spark SQL, Streaming, MLlib i GraphX.",
          "Processament en temps real: Kafka (bus d'esdeveniments), Flink i Spark Structured Streaming. Arquitectures Lambda (una capa per lots i una de velocitat) i Kappa (només streaming).",
        ],
      },
      {
        points: [
          "Clau-valor: accés molt ràpid per clau (Redis, DynamoDB). Ideals per a memòria cau i sessions.",
          "Documentals: documents JSON o BSON amb esquema flexible (MongoDB, Couchbase, CouchDB).",
          "Columnars o de família de columnes: files amb columnes dinàmiques agrupades, optimitzades per a escriptures massives (Cassandra, HBase).",
          "Grafs: nodes i relacions, ideals per a xarxes i relacions complexes (Neo4j, amb el llenguatge Cypher).",
          "Característiques comunes: esquema flexible, escalabilitat horitzontal i, sovint, consistència eventual.",
        ],
      },
      {
        points: [
          "Teorema CAP (Brewer): en un sistema distribuït, davant d'una partició de xarxa, cal triar entre consistència (CP) i disponibilitat (AP).",
          "ACID (bases de dades relacionals) davant BASE (bàsicament disponible, estat flexible, consistència eventual).",
          "Escalabilitat: particionament (sharding) per clau, replicació mestre-esclau o multimestre, i consistència ajustable (quòrums a Cassandra).",
          "Govern de dades: qualitat, catàleg, llinatge, seguretat i protecció de dades personals (anonimització o pseudonimització) i polítiques de retenció.",
        ],
      },
    ],
  },
};
