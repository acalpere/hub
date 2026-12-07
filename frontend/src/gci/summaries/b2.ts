import type { TopicSummary } from "./types";

// Bloc 2 · Tecnologia bàsica.
export const B2: Record<string, TopicSummary> = {
  "b2-t1": {
    idea: "Del maquinari al núvol: com funciona un ordinador (CPU, memòria, busos, E/S), quines arquitectures hi ha (x86, ARM, GPU), com s'escala (paral·lelisme, clústers, supercomputació) i com la virtualització fa possible el núvol amb els seus models de servei i de desplegament.",
    parts: [
      {
        points: [
          "Arquitectura de Von Neumann: CPU (unitat de control, ALU i registres), memòria compartida per a dades i instruccions, i E/S, connectades per busos de dades, d'adreces i de control. A l'arquitectura Harvard, dades i instruccions tenen memòries separades.",
          "Cicle d'instrucció: cerca (fetch), descodificació, execució i escriptura del resultat. El pipelining solapa fases; els processadors superescalars executen diverses instruccions per cicle.",
          "Jerarquia de memòria, de més ràpida i petita a més lenta i gran: registres, memòria cau (L1, L2, L3), RAM, SSD i disc. Funciona gràcies al principi de localitat temporal i espacial.",
          "E/S: per sondeig (polling), per interrupcions i per DMA (accés directe a memòria sense passar per la CPU). Busos actuals: PCIe; emmagatzematge per NVMe sobre PCIe.",
          "Mesures: freqüència de rellotge, IPC (instruccions per cicle), MIPS i FLOPS. Llei d'Amdahl: la millora global queda limitada per la part que no es pot millorar o paral·lelitzar.",
        ],
      },
      {
        points: [
          "CISC (x86 d'Intel i AMD) té instruccions complexes i de longitud variable. RISC (ARM, RISC-V) té instruccions simples i de longitud fixa, amb més eficiència energètica.",
          "ARM domina mòbils i guanya pes en servidors i portàtils. RISC-V és una arquitectura de conjunt d'instruccions oberta i sense llicències.",
          "GPU: milers de nuclis senzills per a paral·lelisme de dades massiu (model SIMD/SIMT), clau per a gràfics, HPC i entrenament d'IA.",
          "Acceleradors: TPU i NPU (xarxes neuronals), FPGA (maquinari reconfigurable), ASIC (circuit dissenyat per a una sola tasca) i DPU o SmartNIC (descarregar la xarxa i l'emmagatzematge).",
          "Classificació de Flynn: SISD, SIMD, MISD i MIMD. Els multinuclis i els clústers són MIMD; les GPU i les instruccions vectorials (AVX) són SIMD.",
        ],
      },
      {
        points: [
          "Memòria compartida (SMP o UMA, i NUMA si l'accés depèn del node) davant memòria distribuïda (clústers que es comuniquen per pas de missatges amb MPI).",
          "Clústers: d'alta disponibilitat (redundància), de balanceig de càrrega i d'alt rendiment (HPC). Grid: recursos distribuïts geogràficament i compartits.",
          "Supercomputació: classificació TOP500 per rendiment en el test LINPACK (FLOPS) i Green500 per eficiència energètica. A Espanya, el MareNostrum 5 del Barcelona Supercomputing Center, dins la xarxa europea EuroHPC.",
          "Escalabilitat vertical (scale up, més recursos a la mateixa màquina) i horitzontal (scale out, més màquines). Llei d'Amdahl (problema fix) i llei de Gustafson (problema que creix amb els recursos).",
        ],
      },
      {
        points: [
          "La virtualització abstreu el maquinari: un hipervisor executa diverses màquines virtuals aïllades, cadascuna amb el seu sistema operatiu.",
          "Hipervisor de tipus 1, nu o bare metal (VMware ESXi, Hyper-V, KVM, Xen), i de tipus 2, allotjat sobre un sistema operatiu (VirtualBox, VMware Workstation).",
          "Els contenidors virtualitzen a nivell de sistema operatiu: comparteixen el nucli, són més lleugers i arrenquen en segons. Es basen en namespaces i cgroups de Linux.",
          "El núvol afegeix a la virtualització l'autoservei sota demanda, l'accés per xarxa, el pool de recursos compartit, l'elasticitat ràpida i el servei mesurat. Són les cinc característiques del NIST.",
        ],
      },
      {
        points: [
          "Models de servei (NIST): IaaS (el proveïdor dona infraestructura, com màquines virtuals, xarxa i disc), PaaS (plataforma per desplegar aplicacions sense gestionar servidors) i SaaS (aplicació acabada). També FaaS o serverless i CaaS.",
          "Responsabilitat compartida: com més amunt de la pila (IaaS → PaaS → SaaS), més responsabilitat assumeix el proveïdor. El client sempre és responsable de les seves dades i dels accessos.",
          "Models de desplegament: públic, privat, comunitari i híbrid. El multicloud combina diversos proveïdors per evitar la dependència d'un sol proveïdor (vendor lock-in).",
          "Al sector públic: el núvol ha de complir l'ENS (guia CCN-STIC 823 i serveis certificats al catàleg del CCN, CPSTIC). Es consideren la localització de les dades, la reversibilitat i la portabilitat.",
        ],
      },
    ],
  },
  "b2-t2": {
    idea: "El sistema operatiu gestiona processos, memòria, fitxers i dispositius i n'aïlla els usuaris. A l'examen cauen conceptes teòrics (planificació, memòria virtual, interbloqueig) i administració pràctica de Windows, Linux i mòbils.",
    parts: [
      {
        points: [
          "Un procés és un programa en execució, amb el seu espai d'adreces. Els fils (threads) comparteixen l'espai d'adreces del procés. Estats: nou, preparat, en execució, bloquejat i acabat. Canvi de context.",
          "Planificació de la CPU: FCFS, SJF, per prioritats, Round Robin (quàntum) i cues multinivell. Pot ser apropiativa o no apropiativa. Mètriques: temps de retorn, d'espera i de resposta.",
          "Memòria virtual: paginació (pàgines i marcs, taula de pàgines, TLB) i segmentació. Fallada de pàgina. Algorismes de reemplaçament: FIFO (amb l'anomalia de Belady), òptim, LRU i rellotge. Thrashing.",
          "Concurrència: secció crítica, exclusió mútua, semàfors, mutex i monitors. Interbloqueig (deadlock): requereix exclusió mútua, retenció i espera, no apropiació i espera circular. Es pot prevenir, evitar (algorisme del banquer), detectar o ignorar.",
        ],
      },
      {
        points: [
          "Sistemes de fitxers: NTFS (Windows: ACL, journaling), ext4, XFS i Btrfs (Linux), APFS (macOS) i FAT32 o exFAT (dispositius extraïbles). Els inodes guarden les metadades a Unix.",
          "Assignació de blocs: contigua, enllaçada i indexada. El journaling protegeix la coherència després d'una caiguda.",
          "E/S: controladors (drivers), buffering i spooling, planificació de disc (FCFS, SSTF, SCAN o ascensor, C-SCAN).",
          "Permisos Unix: propietari, grup i altres, amb lectura, escriptura i execució (rwx; per exemple, 755). Bits especials: setuid, setgid i sticky. A Windows, ACL amb permisos NTFS i de recurs compartit (s'aplica el més restrictiu).",
        ],
      },
      {
        points: [
          "Arrencada: firmware (BIOS o UEFI amb Secure Boot), carregador d'arrencada (GRUB, Windows Boot Manager), nucli i procés inicial (systemd a Linux; a Windows, smss, wininit i serveis).",
          "Serveis o dimonis: s'inicien, s'aturen i s'habiliten amb systemctl (Linux) o amb la consola de serveis i Get-Service (Windows).",
          "Paquets: apt/dpkg (Debian i Ubuntu), dnf/rpm (Red Hat), winget i MSI (Windows). Repositoris signats.",
          "Registres: journald i syslog (rsyslog) a Linux; Visor d'esdeveniments a Windows. Rotació de logs.",
          "Automatització: scripts (bash, PowerShell), tasques programades (cron, systemd timers, Programador de tasques) i eines de gestió de configuració (Ansible, Puppet, DSC).",
        ],
      },
      {
        points: [
          "Domini Active Directory: controladors de domini, boscos, arbres, dominis i unitats organitzatives. Es basa en LDAP, Kerberos i DNS.",
          "Directives de grup (GPO): s'apliquen en l'ordre local, lloc, domini i unitat organitzativa (LSDOU); l'última guanya, tret de les opcions «exigit» i «bloquejar herència».",
          "Registre de Windows: base de dades jeràrquica de configuració (HKLM, HKCU, entre altres), que s'edita amb regedit o per GPO.",
          "PowerShell: shell orientada a objectes amb cmdlets verb-nom (Get-Process, Set-Item), canonades d'objectes i administració remota amb WinRM.",
        ],
      },
      {
        points: [
          "Shell (bash): redireccions, canonades i variables. Ordres bàsiques: ls, cd, grep, find, ps, top, chmod, chown, systemctl i journalctl.",
          "systemd: unitats (service, timer, mount, target), dependències, arrencada en paral·lel i registre centralitzat a journald.",
          "Usuaris i grups: /etc/passwd, /etc/shadow i /etc/group; privilegis amb sudo; PAM per a l'autenticació.",
          "Xarxa: configuració amb ip, NetworkManager o netplan, resolució de noms (/etc/resolv.conf, /etc/hosts) i tallafocs (nftables, iptables, firewalld). Seguretat obligatòria amb SELinux o AppArmor.",
        ],
      },
      {
        points: [
          "Android: nucli Linux, capa d'abstracció de maquinari, entorn d'execució ART i framework d'aplicacions. Cada aplicació s'executa amb un usuari propi (sandbox) i amb permisos declarats.",
          "iOS: nucli XNU, aplicacions signades i distribuïdes per l'App Store, sandbox estricta, Secure Enclave per a claus i biometria.",
          "Gestió corporativa: MDM o UEM amb perfils de configuració, Android Enterprise (perfil de treball) i Apple Business Manager. Es tracta a fons al tema 15 del bloc 4.",
        ],
      },
    ],
  },
  "b2-t3": {
    idea: "Com es classifiquen els llenguatges (paradigmes, execució, tipus) i quins criteris es fan servir per triar-ne un en un projecte públic. Preguntes típiques: compilat davant interpretat, bytecode i JIT, tipatge estàtic davant dinàmic, programació funcional i asincronia.",
    parts: [
      {
        points: [
          "Imperatiu: el programa és una seqüència d'ordres que canvien l'estat. Estructurat: només seqüència, selecció i iteració, sense goto (teorema de Böhm-Jacopini).",
          "Orientat a objectes: classes, objectes, encapsulació, herència, polimorfisme i abstracció (Java, C#, C++, Python).",
          "Funcional: funcions pures, immutabilitat, funcions d'ordre superior i recursivitat (Haskell, Lisp, Scala, F#; elements a Java i JavaScript).",
          "Declaratiu: es descriu què es vol, no com s'obté. Inclou el lògic (Prolog), SQL, HTML i els llenguatges de configuració. Llenguatges multiparadigma: Python, Scala, JavaScript, Kotlin.",
        ],
      },
      {
        points: [
          "Compilació: el codi font es tradueix a codi màquina abans d'executar-lo (C, C++, Go, Rust). Fases: anàlisi lèxica, sintàctica i semàntica, codi intermedi, optimització i generació de codi.",
          "Interpretació: el codi s'executa instrucció a instrucció (shell, versions inicials de Python o JavaScript).",
          "Bytecode i màquines virtuals: Java es compila a bytecode per a la JVM i C# a CIL per al CLR. Portabilitat: «escriu una vegada, executa a tot arreu».",
          "JIT (just-in-time): la màquina virtual compila a codi natiu en temps d'execució les parts calentes (HotSpot, RyuJIT, V8). AOT (ahead-of-time): compilació prèvia a codi natiu (GraalVM Native Image, .NET Native AOT).",
        ],
      },
      {
        points: [
          "Tipatge estàtic (es comprova en compilació: Java, C#, Go) i dinàmic (en execució: Python, JavaScript). Tipatge fort i feble segons si permet conversions implícites perilloses. Inferència de tipus (var, auto).",
          "Gestió de memòria: manual (C), recollidor d'escombraries o garbage collector (Java, C#, Go, Python) i model de propietat i préstec (Rust), que garanteix la seguretat de memòria sense recollidor.",
          "Errors: excepcions (try/catch/finally, excepcions comprovades a Java), codis de retorn i tipus resultat (Result o Either). Bones pràctiques: no empassar-se excepcions i alliberar recursos (try-with-resources, using).",
        ],
      },
      {
        points: [
          "Concurrència: diverses tasques progressen alhora. Paral·lelisme: s'executen literalment al mateix temps, en diversos nuclis.",
          "Models: fils amb memòria compartida i bloquejos; pas de missatges (actors, canals de Go); i asincronia amb bucle d'esdeveniments (async/await, promeses o futurs).",
          "Problemes: condicions de carrera, interbloquejos i inanició. Solucions: immutabilitat, estructures concurrents i transaccions.",
          "Programació reactiva: fluxos asíncrons d'esdeveniments amb contrapressió (Reactive Streams; RxJava, Reactor, Spring WebFlux).",
        ],
      },
      {
        points: [
          "Criteris d'elecció: adequació al problema, rendiment, seguretat, maduresa i comunitat, biblioteques i ecosistema, disponibilitat de personal, cost de llicències i suport a llarg termini.",
          "Mantenibilitat: llegibilitat, tipatge, eines (IDE, linters, proves) i convencions. A l'Administració pesen l'estàndard corporatiu i la reutilització.",
          "Usos habituals: Java i .NET per a aplicacions corporatives; JavaScript o TypeScript per al front-end; Python per a dades i IA; C, C++ i Rust per a sistemes i rendiment; Go per a serveis al núvol.",
        ],
      },
    ],
  },
  "b2-t4": {
    idea: "Diferència entre sistemes transaccionals (OLTP, per operar) i analítics (OLAP, per decidir), i el camí de les dades: fonts → ETL o ELT → data warehouse o data mart → models dimensionals → quadres de comandament i KPI, amb qualitat i govern de dades.",
    parts: [
      {
        points: [
          "OLTP: moltes transaccions curtes de lectura i escriptura, dades actuals i detallades, esquemes normalitzats i molts usuaris concurrents. Exemple: gestió d'expedients.",
          "OLAP: consultes complexes de lectura sobre grans volums històrics i agregats, esquemes desnormalitzats (dimensionals) i pocs usuaris analistes.",
          "Operacions OLAP: drill-down (baixar de nivell), roll-up (agregar), slice (fixar una dimensió), dice (subcub) i pivot (girar els eixos).",
          "Implementacions: MOLAP (cub multidimensional), ROLAP (sobre una base de dades relacional) i HOLAP (híbrid).",
        ],
      },
      {
        points: [
          "Data warehouse (definició d'Inmon): col·lecció de dades orientada a temes, integrada, no volàtil i variant en el temps, per donar suport a la presa de decisions.",
          "Data mart: subconjunt departamental. Enfocament d'Inmon: primer el magatzem corporatiu i després els data marts. Enfocament de Kimball: data marts dimensionals connectats per un bus de dimensions conformades.",
          "ETL: extreure, transformar en una àrea intermèdia (staging) i carregar. ELT: carregar primer i transformar dins del magatzem, habitual al núvol. Càrregues completes o incrementals (CDC).",
          "Data lake: dades en brut de qualsevol format. Lakehouse: combina el data lake amb les capacitats d'un data warehouse.",
        ],
      },
      {
        points: [
          "Taula de fets: mesures numèriques (imports, nombre d'expedients) amb claus forasteres a les dimensions. El gra és el nivell de detall d'una fila.",
          "Dimensions: el context de l'anàlisi (temps, territori, producte). Contenen jerarquies, com any → trimestre → mes.",
          "Esquema en estrella: una taula de fets central amb dimensions desnormalitzades; és més simple i més ràpid. Floc de neu: dimensions normalitzades en diverses taules. Constel·lació: diverses taules de fets que comparteixen dimensions.",
          "Dimensions lentament canviants (SCD): tipus 1 sobreescriu, tipus 2 afegeix una fila nova amb dates de vigència i conserva l'historial, tipus 3 guarda una columna amb el valor anterior.",
        ],
      },
      {
        points: [
          "DSS (sistemes de suport a les decisions): models i dades per analitzar alternatives (què passaria si…).",
          "EIS (sistemes d'informació executiva): visió resumida i gràfica per a la direcció, amb possibilitat de drill-down.",
          "Altres eines: informes, consultes ad hoc, mineria de dades, analítica predictiva i BI d'autoservei (Power BI, Tableau, Qlik, Superset).",
        ],
      },
      {
        points: [
          "Quadre de comandament: conjunt d'indicadors per seguir objectius. El quadre de comandament integral (Kaplan i Norton) té quatre perspectives: financera, de clients, de processos interns i d'aprenentatge i creixement.",
          "KPI: indicadors clau, mesurables, amb objectiu i responsable. Criteris SMART: específics, mesurables, assolibles, rellevants i limitats en el temps.",
          "Qualitat de dades: exactitud, completesa, coherència, actualitat, validesa i unicitat. Perfilat i neteja de dades.",
          "Govern de dades: rols (propietari i custodi de dades o data steward), glossari, metadades, llinatge de dades i polítiques. Marc DAMA-DMBOK.",
        ],
      },
    ],
  },
  "b2-t5": {
    idea: "Fonaments de bases de dades: l'arquitectura ANSI/SPARC de tres nivells i la independència de dades, el model relacional (claus, integritat, àlgebra), SQL complet (DDL, DML, DCL, TCL), transaccions ACID i connectivitat (ODBC, JDBC).",
    parts: [
      {
        points: [
          "Nivell extern: les vistes de cada usuari o aplicació. Nivell conceptual: l'estructura lògica global (entitats, relacions, restriccions). Nivell intern: l'emmagatzematge físic (fitxers, índexs).",
          "Correspondències entre nivells: externa/conceptual i conceptual/interna.",
          "Independència lògica: canviar l'esquema conceptual sense afectar les vistes externes ni les aplicacions. Independència física: canviar l'emmagatzematge sense afectar l'esquema conceptual.",
          "El SGBD tradueix les peticions entre nivells. El diccionari de dades o catàleg guarda les metadades.",
        ],
      },
      {
        points: [
          "Model relacional (Codd, 1970): relació o taula, tupla o fila, atribut o columna, domini, grau (nombre d'atributs) i cardinalitat (nombre de tuples).",
          "Claus: superclau, clau candidata (superclau mínima), clau primària (la candidata escollida), claus alternatives i clau forana (referencia la primària d'una altra taula).",
          "Integritat: d'entitat (la clau primària no pot ser nul·la ni repetida), referencial (la clau forana ha d'existir o ser nul·la; accions ON DELETE o ON UPDATE CASCADE, SET NULL, RESTRICT) i de domini.",
          "Àlgebra relacional: selecció (σ, filtrar files), projecció (π, triar columnes), unió, diferència, producte cartesià, renomenament i, com a derivades, intersecció, combinació (join) i divisió.",
        ],
      },
      {
        points: [
          "DDL (definició): CREATE, ALTER, DROP, TRUNCATE.",
          "DML (manipulació): SELECT, INSERT, UPDATE, DELETE, MERGE. Alguns autors separen SELECT com a DQL.",
          "DCL (control): GRANT i REVOKE.",
          "TCL (transaccions): COMMIT, ROLLBACK, SAVEPOINT i SET TRANSACTION.",
          "Diferències de supressió: DELETE esborra files amb filtre i es pot desfer; TRUNCATE buida la taula sense filtre; DROP elimina l'objecte sencer.",
        ],
      },
      {
        points: [
          "Ordre lògic d'execució del SELECT: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY. WHERE filtra files i HAVING filtra grups.",
          "Combinacions (JOIN): INNER (només coincidències), LEFT, RIGHT i FULL OUTER (també les files sense coincidència) i CROSS (producte cartesià).",
          "Subconsultes: escalars, amb IN, EXISTS, ANY o ALL, i correlacionades (depenen de la fila exterior). Operadors de conjunt: UNION (sense duplicats), UNION ALL, INTERSECT i EXCEPT.",
          "Vistes: consultes desades que es fan servir com a taules virtuals, per seguretat i simplicitat. Les vistes materialitzades guarden el resultat.",
          "Índexs: arbre B+ (per a rangs i igualtats), hash (només igualtats) i bitmap (columnes amb pocs valors diferents). Acceleren les lectures però alenteixen les escriptures.",
        ],
      },
      {
        points: [
          "Transacció: unitat lògica de treball que s'executa sencera o no s'executa.",
          "ACID: atomicitat (tot o res), consistència (d'un estat vàlid a un altre de vàlid), aïllament (les transaccions concurrents no s'interfereixen) i durabilitat (el que s'ha confirmat sobreviu a una fallada).",
          "Nivells d'aïllament SQL: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ i SERIALIZABLE. Anomalies que eviten progressivament: lectura bruta, lectura no repetible i fantasmes.",
          "Recuperació: registre de transaccions (WAL), punts de control i operacions de desfer (undo) i refer (redo). Es tracta més a fons al tema 4 del bloc 3.",
        ],
      },
      {
        points: [
          "ODBC: API estàndard (originalment de Microsoft) per accedir a qualsevol SGBD amb un controlador. JDBC: l'equivalent per a Java (DriverManager, Connection, PreparedStatement, ResultSet).",
          "Altres: ADO.NET (.NET), OLE DB, i ORM com JPA/Hibernate o Entity Framework, que s'hi recolzen.",
          "Estàndards SQL d'ISO/IEC 9075: SQL-86, SQL-92 (la base), SQL:1999 (recursivitat, disparadors, orientació a objectes), SQL:2003 (XML, funcions de finestra), SQL:2011 (temporal), SQL:2016 (JSON) i SQL:2023 (consultes de grafs).",
          "Les consultes parametritzades (PreparedStatement) eviten la injecció SQL.",
        ],
      },
    ],
  },
  "b2-t6": {
    idea: "Com es reparteix una aplicació entre màquines: client-servidor en dues o tres capes, separació entre presentació, negoci i dades, i com es comuniquen els components amb serveis web (SOAP o REST) i formats d'intercanvi (XML, JSON), sense perdre escalabilitat ni tolerància a fallades.",
    parts: [
      {
        points: [
          "Client-servidor: el client demana i el servidor respon. El client pot ser «gras» (amb lògica) o «prim» (només presentació, com un navegador).",
          "Dues capes: client i servidor de base de dades, amb la lògica al client o en procediments emmagatzemats.",
          "Tres capes: presentació, servidor d'aplicacions (lògica de negoci) i dades. Millora l'escalabilitat, la seguretat i el manteniment.",
          "N capes: s'hi afegeixen balancejadors, memòries cau, serveis i passarel·les. Middleware: programari intermedi com RPC, missatgeria (MOM) i servidors d'aplicacions.",
        ],
      },
      {
        points: [
          "Presentació: interfície d'usuari i validació bàsica. Negoci: regles, processos i transaccions. Dades: persistència i accés.",
          "Separació de responsabilitats: cada capa només coneix la inferior, de manera que es pot substituir o escalar per separat.",
          "Patrons: MVC (model, vista, controlador), MVP, MVVM i arquitectura hexagonal (ports i adaptadors).",
        ],
      },
      {
        points: [
          "Arquitectura web: navegador → HTTP o HTTPS → servidor web → servidor d'aplicacions → base de dades. Hi poden haver CDN, proxies invers i balancejadors.",
          "API: contracte entre components. Gestió d'API: passarel·la (API gateway), quotes, autenticació i versionat.",
          "SOA (arquitectura orientada a serveis): serveis reutilitzables i poc acoblats, sovint amb un bus de serveis empresarial (ESB). Els microserveis porten la idea més lluny, amb desplegament independent (tema 7).",
        ],
      },
      {
        points: [
          "SOAP: protocol de missatges XML (sobre, capçalera i cos), independent del transport. Contracte formal en WSDL. Estàndards WS-*, com WS-Security per signar i xifrar missatges. Habitual en intercanvis entre administracions (SCSP).",
          "REST: estil arquitectònic de Fielding basat en recursos identificats per URI i en els verbs HTTP. GET és segur i idempotent; PUT i DELETE són idempotents; POST no ho és. Sense estat, amb memòria cau i interfície uniforme (HATEOAS).",
          "Codis HTTP: 2xx èxit (200, 201 creat, 204), 3xx redirecció, 4xx error del client (400, 401 no autenticat, 403 prohibit, 404, 409) i 5xx error del servidor (500, 503).",
          "JSON: lleuger, natiu a JavaScript i el format dominant a REST. XML: més verbós, amb esquemes (XSD) i espais de noms. Les API REST es descriuen amb OpenAPI.",
        ],
      },
      {
        points: [
          "Interoperabilitat: formats i protocols estàndard i contractes estables i versionats.",
          "Estat: un servidor sense estat permet escalar horitzontalment. L'estat de sessió es guarda al client (token, com JWT) o en un magatzem compartit (Redis), no a la memòria d'un sol node (afinitat de sessió).",
          "Escalabilitat: balanceig de càrrega (round robin, menys connexions), memòria cau, rèpliques i particionament.",
          "Tolerància a fallades: redundància, comprovacions de salut, reintents amb espera exponencial, temps d'espera i interruptor de circuit (circuit breaker).",
        ],
      },
    ],
  },
  "b2-t7": {
    idea: "Els contenidors empaqueten una aplicació amb les seves dependències i s'executen aïllats sobre el mateix nucli. Kubernetes els orquestra a escala. Els microserveis en treuen profit, però a canvi de complexitat distribuïda: observabilitat, resiliència i consistència eventual.",
    parts: [
      {
        points: [
          "Imatge: plantilla immutable i en capes. Contenidor: instància en execució d'una imatge. Registre: magatzem d'imatges (Docker Hub, Harbor, registres al núvol).",
          "Estàndards OCI (Open Container Initiative) per al format d'imatge i l'entorn d'execució. Entorns d'execució: containerd, CRI-O i runc.",
          "Namespaces (aïllament de PID, xarxa, muntatges, usuaris, UTS i IPC) i cgroups (limiten CPU, memòria i E/S). El contenidor comparteix el nucli de l'amfitrió, a diferència d'una màquina virtual.",
          "Seguretat: imatges mínimes i signades, escaneig de vulnerabilitats, no executar com a root i sistema de fitxers de només lectura.",
        ],
      },
      {
        points: [
          "Dockerfile: FROM, RUN, COPY, ENV, EXPOSE, ENTRYPOINT o CMD. Cada instrucció genera una capa que es reaprofita amb la memòria cau.",
          "Construccions en diverses etapes (multi-stage): es compila en una imatge i es copia només el resultat a una imatge final petita.",
          "Volums: persistència fora del cicle de vida del contenidor. Els bind mounts munten un directori de l'amfitrió.",
          "Xarxes: bridge (per defecte), host, none i overlay (entre amfitrions). Publicació de ports. Docker Compose defineix aplicacions de diversos contenidors.",
        ],
      },
      {
        points: [
          "Microserveis: serveis petits, centrats en una capacitat de negoci, amb dades pròpies i desplegament independent.",
          "API gateway: punt d'entrada únic que encamina, autentica, limita el trànsit i agrega respostes. Patró BFF (backend per a front-end).",
          "Descobriment de serveis: al costat del client o del servidor, amb un registre (Consul, Eureka, DNS de Kubernetes).",
          "Configuració externalitzada (factors de l'aplicació de dotze factors), servidor de configuració i secrets en un magatzem segur.",
        ],
      },
      {
        points: [
          "Pod: unitat mínima, amb un o més contenidors que comparteixen xarxa i volums. Deployment: estat desitjat amb rèpliques i actualitzacions progressives (rolling update). StatefulSet per a serveis amb estat i DaemonSet per tenir un pod a cada node.",
          "Service: adreça estable i balanceig cap als pods (ClusterIP, NodePort, LoadBalancer). Ingress: encaminament HTTP extern per amfitrió o ruta.",
          "ConfigMap (configuració) i Secret (dades sensibles, codificades en base64; cal xifrar-les en repòs). Namespaces per separar entorns. RBAC.",
          "Pla de control: servidor d'API, etcd, planificador i gestor de controladors. Nodes: kubelet, kube-proxy i entorn d'execució de contenidors.",
        ],
      },
      {
        points: [
          "Observabilitat: mètriques (Prometheus), registres (ELK o Loki) i traces distribuïdes (OpenTelemetry, Jaeger). Comprovacions liveness i readiness.",
          "Escalat: horitzontal de pods (HPA, per CPU o mètriques), vertical (VPA) i del clúster (cluster autoscaler).",
          "Resiliència: reintents, temps d'espera, interruptor de circuit, bulkhead (compartiments) i degradació controlada.",
          "Service mesh (Istio, Linkerd): un sidecar o proxy gestiona mTLS, encaminament, reintents i telemetria sense tocar el codi.",
        ],
      },
      {
        points: [
          "Avantatges: desplegament i escalat independents, equips autònoms, llibertat tecnològica i aïllament de fallades.",
          "Inconvenients: complexitat de xarxa, latència, proves més difícils, operació costosa i dades distribuïdes.",
          "Teorema CAP: davant d'una partició de xarxa, cal triar entre consistència i disponibilitat. Els microserveis acostumen a acceptar consistència eventual.",
          "Transaccions distribuïdes: patró Saga (seqüència de transaccions locals amb accions compensatòries), patró outbox, esdeveniments i CQRS.",
        ],
      },
    ],
  },
  "b2-t8": {
    idea: "Els models de capes OSI i TCP/IP i els protocols que hi viuen: Ethernet, ARP, IP, ICMP, TCP i UDP, i els d'aplicació. Adreçament IPv4 i IPv6 amb subxarxes, NAT i ports, encaminament i mecanismes de control (MTU, finestres, congestió, QoS). És un tema amb molts càlculs i números de port.",
    parts: [
      {
        points: [
          "OSI (ISO 7498), set capes de baix a dalt: 1 física, 2 enllaç, 3 xarxa, 4 transport, 5 sessió, 6 presentació, 7 aplicació.",
          "TCP/IP, quatre capes: accés a la xarxa (o enllaç), internet, transport i aplicació. Algunes fonts en separen la física i en compten cinc.",
          "Unitats de dades: bit (física), trama (enllaç), paquet o datagrama (xarxa), segment en TCP o datagrama en UDP (transport) i missatge (aplicació). Encapsulació i desencapsulació.",
          "Dispositius per capa: concentrador o repetidor (1), commutador o pont (2), encaminador (3), tallafocs i passarel·les (de la 3 a la 7).",
        ],
      },
      {
        points: [
          "Ethernet (IEEE 802.3): adreces MAC de 48 bits; la trama porta MAC de destinació i d'origen, tipus, dades (de 46 a 1500 bytes) i FCS.",
          "ARP: tradueix adreces IP a MAC dins d'una xarxa local. A IPv6 ho fa NDP. IP: lliurament de paquets sense connexió i sense garantia (best effort).",
          "ICMP: missatges de control i error (echo per a ping, destinació inabastable, temps excedit per a traceroute).",
          "TCP: orientat a connexió (encaixada en tres passos SYN, SYN-ACK, ACK), fiable, ordenat i amb control de flux i de congestió. UDP: sense connexió, lleuger i sense garanties (DNS, VoIP, streaming).",
          "Ports coneguts: 20/21 FTP, 22 SSH, 23 Telnet, 25 SMTP, 53 DNS, 67/68 DHCP, 80 HTTP, 110 POP3, 123 NTP, 143 IMAP, 161/162 SNMP, 389 LDAP, 443 HTTPS, 445 SMB, 636 LDAPS, 3389 RDP.",
        ],
      },
      {
        points: [
          "IPv4: 32 bits. Antigues classes A, B i C. Adreces privades (RFC 1918): 10.0.0.0/8, 172.16.0.0/12 i 192.168.0.0/16. Bucle local: 127.0.0.0/8.",
          "CIDR i subxarxes: en una /n hi ha 2^(32−n) adreces i 2^(32−n) − 2 amfitrions útils (una /24 en té 254; una /26, 62). Les màscares de longitud variable (VLSM) permeten subxarxes de mides diferents.",
          "NAT: tradueix adreces privades a públiques. NAPT o PAT fa servir ports perquè moltes màquines comparteixin una sola IP.",
          "IPv6: 128 bits en notació hexadecimal, que es pot abreujar amb ::. Tipus d'adreces: unicast (global, enllaç local fe80::/10, local única fc00::/7), multicast i anycast; IPv6 no té broadcast. Autoconfiguració SLAAC i capçalera simplificada.",
          "Ports: de 0 a 1023 coneguts, de 1024 a 49151 registrats i de 49152 a 65535 dinàmics.",
        ],
      },
      {
        points: [
          "Encaminament estàtic: rutes configurades a mà. És simple i previsible, però no s'adapta a fallades.",
          "Encaminament dinàmic. Vector distància: RIP, amb el nombre de salts com a mètrica i un màxim de 15. Estat d'enllaç: OSPF (algorisme de Dijkstra, àrees amb la 0 com a troncal) i IS-IS. Vector de camí: BGP, entre sistemes autònoms.",
          "IGP (dins d'un sistema autònom: RIP, OSPF, EIGRP) davant EGP (entre sistemes autònoms: BGP).",
          "Selecció de ruta: primer el prefix més llarg, després la distància administrativa i, finalment, la mètrica.",
        ],
      },
      {
        points: [
          "MTU: mida màxima de trama (1500 bytes a Ethernet). IPv4 permet fragmentar als encaminadors, llevat que el bit DF ho impedeixi. IPv6 només fragmenta a l'origen i fa servir el descobriment de la MTU del camí (PMTUD).",
          "Control de flux a TCP: finestra lliscant anunciada pel receptor. Control de congestió: arrencada lenta, evitació de congestió, retransmissió ràpida i recuperació ràpida. Algorismes CUBIC i BBR.",
          "QoS: Intserv (reserva de recursos amb RSVP) davant Diffserv (marcatge DSCP per classes, com EF per a veu). Cues amb prioritat i modelatge (shaping) o retallada (policing) del trànsit.",
          "Paràmetres de qualitat: amplada de banda, latència, variació de la latència (jitter) i pèrdua de paquets.",
        ],
      },
    ],
  },
  "b2-t9": {
    idea: "Llenguatges de marques (de SGML a HTML i XML) amb les seves tecnologies associades (DTD, XSD, XPath, XSLT, XQuery), JSON com a alternativa lleugera i els llenguatges de script, sobretot JavaScript, amb els riscos de seguretat que comporten a la web.",
    parts: [
      {
        points: [
          "SGML (ISO 8879, 1986): metallenguatge per definir llenguatges de marques. Separa el contingut i l'estructura de la presentació.",
          "Un document SGML té una declaració SGML, una definició de tipus de document (DTD) i la instància del document.",
          "HTML va néixer com una aplicació d'SGML. XML n'és un subconjunt simplificat pensat per a la web.",
        ],
      },
      {
        points: [
          "HTML actual: estàndard viu del WHATWG (HTML5). Elements semàntics com header, nav, main, article, section, aside i footer, a més d'encapçalaments jeràrquics.",
          "DOM: representació en arbre del document que els scripts poden llegir i modificar.",
          "Formularis: form amb tipus d'input (email, date, number, entre altres), validació nativa (required, pattern), etiquetes (label) associades i mètodes GET o POST.",
          "Recursos enllaçats: CSS (link), scripts (script, amb defer o async), imatges responsive (srcset, picture) i àudio i vídeo natius. La semàntica correcta és clau per a l'accessibilitat.",
        ],
      },
      {
        points: [
          "XML: un document ben format segueix la sintaxi (una arrel, etiquetes tancades i ben niades, atributs entre cometes). Un document vàlid, a més, compleix un esquema.",
          "Espais de noms (xmlns): eviten conflictes de noms associant prefixos a URI.",
          "DTD: gramàtica bàsica, sense tipus de dades. XSD (XML Schema): escrit en XML, amb tipus de dades, cardinalitats i espais de noms. Alternatives: RELAX NG i Schematron.",
          "XPath: expressions per seleccionar nodes, com /arrel/element[@atribut='x']. XSLT: transforma XML en altres formats amb plantilles. XQuery: llenguatge de consulta sobre XML, amb expressions FLWOR.",
          "API de processament: DOM (arbre complet a memòria) i SAX o StAX (per esdeveniments o en flux, amb poca memòria).",
        ],
      },
      {
        points: [
          "JSON (RFC 8259): objectes, vectors, cadenes, números, booleans i null. És més compacte que XML, però no té espais de noms ni comentaris.",
          "Validació amb JSON Schema. Variants: JSON-LD (dades enllaçades), GeoJSON i JSON Lines.",
          "És el format habitual a REST. XML continua present a SOAP, a les signatures XAdES i en molts intercanvis administratius (Facturae, SICRES).",
        ],
      },
      {
        points: [
          "JavaScript (ECMAScript): s'executa al navegador en una sandbox amb un sol fil i un bucle d'esdeveniments, i al servidor amb Node.js. TypeScript hi afegeix tipatge estàtic.",
          "Altres llenguatges de script: Python, PHP, Perl, Bash i PowerShell. En general són interpretats, amb tipatge dinàmic i pensats per automatitzar.",
          "Política del mateix origen (protocol, amfitrió i port); CORS la relaxa de manera controlada.",
          "Riscos: XSS (injecció de scripts), que es prevé escapant la sortida i amb una política de seguretat de continguts (CSP); CSRF, que es prevé amb tokens i galetes SameSite; i biblioteques de tercers vulnerables, que es controlen amb la integritat de subrecursos (SRI) i l'auditoria de dependències.",
        ],
      },
    ],
  },
  "b2-t10": {
    idea: "Gestionar riscos és identificar què volem protegir (actius), què els pot passar (amenaces que exploten vulnerabilitats), amb quin impacte i probabilitat, i decidir com es tracta el risc. A l'Administració es fa amb MAGERIT i l'eina PILAR, perquè l'ENS ho exigeix.",
    parts: [
      {
        points: [
          "Actius: informació, serveis, aplicacions, equips, comunicacions, suports, instal·lacions i persones. Els actius essencials són la informació i els serveis.",
          "Dependències: els actius inferiors (maquinari, xarxa) sostenen els superiors (serveis), i el risc es propaga cap amunt.",
          "Amenaça: esdeveniment que pot causar dany. Pot ser natural, d'origen industrial, un error no intencionat o un atac intencionat.",
          "Vulnerabilitat: feblesa que una amenaça pot aprofitar. Salvaguarda o contramesura: procediment o mecanisme que redueix el risc, ja sigui reduint la probabilitat (preventiva) o limitant l'impacte (correctiva o de contenció).",
        ],
      },
      {
        points: [
          "Impacte: dany sobre l'actiu si l'amenaça es materialitza. Risc: impacte ponderat per la probabilitat o freqüència.",
          "Risc potencial o inherent: el que hi hauria sense cap salvaguarda.",
          "Risc residual: el que queda després d'aplicar les salvaguardes, i que la direcció ha d'acceptar formalment.",
          "Nivell de risc acceptable o apetit de risc: el llindar que la direcció fixa per decidir què cal tractar.",
        ],
      },
      {
        points: [
          "Qualitativa: escales de nivells (molt alt, alt, mitjà, baix) i matrius d'impacte i probabilitat. És ràpida i comprensible, però subjectiva.",
          "Quantitativa: valors econòmics. SLE (pèrdua per esdeveniment) = valor de l'actiu × factor d'exposició. ALE (pèrdua anual esperada) = SLE × ARO (taxa anual d'ocurrència).",
          "Una salvaguarda és rendible si la reducció d'ALE que aconsegueix supera el seu cost anual.",
          "MAGERIT admet tots dos enfocaments: un model qualitatiu i un de quantitatiu.",
        ],
      },
      {
        points: [
          "Mitigar o reduir: aplicar salvaguardes.",
          "Evitar o eliminar: deixar de fer l'activitat o canviar-la perquè el risc desaparegui.",
          "Transferir o compartir: assegurances o externalització. Es transfereix l'impacte econòmic, però la responsabilitat continua sent pròpia.",
          "Acceptar o assumir: decisió documentada de la direcció quan el risc és dins del nivell acceptable o el cost de tractar-lo és desproporcionat.",
        ],
      },
      {
        points: [
          "MAGERIT v3 (2012): metodologia d'anàlisi i gestió de riscos del Consell d'Administració Electrònica. Té tres llibres: el mètode, el catàleg d'elements (tipus d'actius, dimensions, amenaces i salvaguardes) i la guia de tècniques.",
          "Dimensions de valoració: disponibilitat, integritat, confidencialitat, autenticitat i traçabilitat, les mateixes de l'ENS.",
          "PILAR: eina del CCN que implementa MAGERIT i n'existeixen versions reduïdes (µPILAR). Genera la declaració d'aplicabilitat i el perfil de l'ENS.",
          "Relació: l'ENS obliga a fer una anàlisi de riscos (art. 14) i n'escala el rigor segons la categoria. La ISO/IEC 27005 dona les directrius de gestió de riscos per a un sistema de gestió de seguretat ISO 27001; la ISO 31000 és el marc general de gestió de riscos.",
        ],
        refs: [{ law: "ens", articles: ["7", "14"] }],
      },
      {
        points: [
          "Registre de riscos: per a cada risc, la descripció, el propietari, la valoració inherent i residual, el tractament decidit i el pla d'acció amb terminis.",
          "Seguiment: revisió periòdica i quan hi ha canvis significatius (sistemes nous, incidents, amenaces noves). Indicadors de risc (KRI).",
          "Comunicació: informar la direcció per obtenir l'acceptació formal del risc residual i informar les parts interessades.",
          "Cicle de millora contínua de Deming (planificar, fer, verificar i actuar), coherent amb l'ENS i amb la ISO 27001.",
        ],
      },
    ],
  },
  "b2-t11": {
    idea: "L'auditoria informàtica examina de manera independent si els sistemes i els controls són adequats i funcionen. Cal conèixer-ne el procés (planificació, evidències, informe i seguiment), els tipus de controls, els marcs de referència (COBIT, ISO, ITIL) i les auditories específiques de l'ENS i de protecció de dades.",
    parts: [
      {
        points: [
          "Objectiu: emetre una opinió fundada sobre la confidencialitat, integritat i disponibilitat de la informació, l'eficàcia i eficiència dels sistemes i el compliment normatiu.",
          "Abast: quins sistemes, processos, ubicacions i període s'auditen.",
          "Independència i objectivitat: l'auditor no pot auditar el que ha dissenyat o gestiona. Pot ser interna o externa.",
          "Risc d'auditoria = risc inherent × risc de control × risc de detecció. L'auditor només controla el risc de detecció, augmentant les proves.",
        ],
      },
      {
        points: [
          "Planificació: conèixer l'entitat, avaluar els riscos, definir objectius i programa i assignar recursos.",
          "Mostreig estadístic (aleatori, sistemàtic, estratificat) o no estadístic (per criteri de l'auditor). Mostreig per atributs per a controls i per variables per a imports.",
          "Evidència: ha de ser suficient (quantitat), adequada (rellevant i fiable) i documentada als papers de treball. Tècniques: entrevistes, revisió de documents, observació, inspecció, recàlcul, reexecució i tècniques assistides per ordinador (CAAT).",
          "Proves de compliment (el control existeix i funciona) i proves substantives (la informació és correcta).",
          "Informe: abast, metodologia, troballes (no conformitats majors i menors, observacions), conclusions, opinió i recomanacions. Es comenta amb l'auditat abans de tancar-lo.",
        ],
      },
      {
        points: [
          "Controls generals: afecten tot l'entorn, com l'organització, la seguretat física i lògica, la gestió de canvis, les operacions, les còpies i la continuïtat.",
          "Controls d'aplicació: d'entrada (validacions), de processament (integritat dels càlculs), de sortida (distribució i conciliació) i d'interfícies.",
          "Per naturalesa: preventius, detectius i correctius. Per execució: manuals, automàtics o semiautomàtics.",
          "Segregació de funcions: qui desenvolupa no hauria de passar els canvis a producció ni administrar-los.",
        ],
      },
      {
        points: [
          "COBIT (ISACA): marc de govern i gestió de les TI. La versió COBIT 2019 separa els objectius de govern (EDM: avaluar, dirigir i supervisar) dels de gestió.",
          "ISO/IEC 27001 (sistema de gestió de seguretat de la informació, certificable) i ISO/IEC 27002 (guia de controls; la versió de 2022 té 93 controls en quatre temes: organitzatius, de persones, físics i tecnològics).",
          "ISO 19011 (directrius per auditar sistemes de gestió) i ISO/IEC 20000 (gestió de serveis TI). ITIL 4 és el marc de bones pràctiques de gestió de serveis.",
          "Normes d'auditoria: ITAF d'ISACA, certificació CISA i normes internacionals d'auditoria interna (IIA). En el sector públic, també el Tribunal de Comptes i la Intervenció General (IGAE).",
        ],
      },
      {
        points: [
          "Auditoria ENS (RD 311/2022, art. 31): almenys cada 2 anys per a les categories mitjana i alta, i també quan hi ha canvis substancials. La fan auditors qualificats segons la guia CCN-STIC 802 i porta a la certificació de conformitat, emesa per entitats acreditades.",
          "Protecció de dades: verificar el registre d'activitats, les bases jurídiques, l'exercici de drets, els contractes d'encarregat, les avaluacions d'impacte, les violacions de seguretat i les mesures de l'art. 32 de l'RGPD.",
          "Seguretat física: control d'accessos al CPD, condicions ambientals, energia, detecció i extinció d'incendis i protecció dels suports.",
          "La declaració d'aplicabilitat i el perfil de compliment marquen quines mesures s'han de verificar.",
        ],
        refs: [{ law: "ens", articles: ["31", "38"] }],
      },
      {
        points: [
          "Pla d'acció: per a cada troballa, l'acció correctora, el responsable i la data, prioritzats segons el risc.",
          "Seguiment: verificar que les accions s'han implantat i són eficaces. Si no, s'escala a la direcció.",
          "Les no conformitats de l'ENS s'han de resoldre per mantenir la certificació. L'informe es presenta al responsable del sistema i al de seguretat, que en proposen les mesures.",
        ],
      },
    ],
  },
  "b2-t12": {
    idea: "Atenció a la ciutadania com a servei multicanal mesurable: centres de contacte amb nivells d'atenció, CRM per tenir la visió única del ciutadà i la traçabilitat, canals (telèfon, web, correu, xat, xarxes), IVR amb reconeixement de veu i indicadors i SLA per gestionar-lo.",
    parts: [
      {
        points: [
          "Centre d'atenció (call center) davant centre de contacte o d'interaccions (multicanal i omnicanal, amb una sola visió de la persona en tots els canals).",
          "Nivells: nivell 0 (autoservei: web, preguntes freqüents, IVR, bots), nivell 1 (agents generalistes, resolució en el primer contacte), nivell 2 (especialistes) i nivell 3 (experts, proveïdors o desenvolupament).",
          "Escalat funcional (a un nivell més especialitzat) i jeràrquic (a un responsable).",
          "Model de servei: horaris, protocols i argumentaris, base de coneixement i formació.",
        ],
      },
      {
        points: [
          "CRM (gestió de les relacions amb el client): base de dades única de les persones i de les seves interaccions, casos, peticions i historial.",
          "Tipus: operatiu (automatitza l'atenció, les vendes i el màrqueting), analític (explota les dades: segmentació i predicció) i col·laboratiu (comparteix informació entre canals i unitats).",
          "Gestió de casos o tiquets: obertura, assignació, seguiment, resolució i tancament, amb traçabilitat completa.",
          "Segmentació per perfils i necessitats. Al sector públic s'ha de complir l'RGPD (base jurídica, minimització i conservació).",
        ],
      },
      {
        points: [
          "Telefònic: síncron i universal. Cal dimensionar els agents segons el trànsit (model Erlang C).",
          "Web i autoservei: formularis, seu electrònica, cercadors i preguntes freqüents.",
          "Correu electrònic: asíncron, amb plantilles i classificació automàtica.",
          "Xat i assistents virtuals (chatbots, cada vegada més amb IA generativa supervisada). Missatgeria i xarxes socials: escolta activa i resposta pública o privada.",
          "Integració CTI (telefonia i informàtica): en rebre la trucada, l'agent veu la fitxa de la persona (screen pop).",
        ],
      },
      {
        points: [
          "IVR (resposta de veu interactiva): menús automàtics que identifiquen el motiu, encaminen la trucada o resolen consultes senzilles.",
          "DTMF: tons de marcatge del teclat (multifreqüència de doble to).",
          "Reconeixement automàtic de la parla (ASR) i síntesi de veu (TTS). IVR conversacional amb processament del llenguatge natural.",
          "VoiceXML: estàndard del W3C, basat en XML, per descriure diàlegs de veu. Es complementa amb SRGS (gramàtiques) i SSML (síntesi).",
          "Bones pràctiques: menús curts (3 a 5 opcions), sempre una sortida cap a una persona i accessibilitat.",
        ],
      },
      {
        points: [
          "SLA (acord de nivell de servei): compromisos mesurables, com atendre el 80 % de les trucades en 20 segons.",
          "ACD (distribució automàtica de trucades): cues i encaminament per habilitats (skill-based), per prioritat o al primer agent lliure.",
          "Indicadors: nivell de servei, temps mitjà de resposta (ASA), temps mitjà de gestió (AHT), taxa d'abandonament, resolució en el primer contacte (FCR), ocupació dels agents i satisfacció (CSAT, NPS).",
          "Qualitat: escoltes, enquestes, gestió de queixes i millora contínua. Cartes de serveis amb compromisos públics de qualitat.",
        ],
      },
    ],
  },
  "b2-t13": {
    idea: "Seguretat en capes: física (accés, entorn i energia), lògica (identitats i privilegis), operativa (bastionat, vulnerabilitats, EDR, SIEM i SOC) i reactiva (resposta a incidents i anàlisi forense amb cadena de custòdia).",
    parts: [
      {
        points: [
          "Perímetres i zones: control d'accés amb targetes, biometria o portes de seguretat (mantrap), registre de visites i videovigilància.",
          "Entorn: temperatura i humitat controlades, detecció d'incendis (aspiració o fum) i extinció amb gas inert (no aigua als CPD), detecció d'inundacions.",
          "Energia: SAI o UPS (autonomia de minuts), grup electrogen (hores) i doble alimentació a cada equip.",
          "Continuïtat: centre de suport o alternatiu, protecció i destrucció segura de suports. Mesures [mp.if] de l'ENS.",
        ],
      },
      {
        points: [
          "Identificació (qui dius que ets), autenticació (ho demostres), autorització (què pots fer) i traçabilitat (què has fet). En anglès, el conjunt AAA.",
          "Autenticació multifactor, gestió de contrasenyes, inici de sessió únic (SSO) amb SAML o OpenID Connect, i directori corporatiu.",
          "Models d'autorització: DAC (discrecional, decideix el propietari), MAC (obligatori, amb etiquetes), RBAC (per rols) i ABAC (per atributs).",
          "Mínim privilegi i necessitat de conèixer; segregació de funcions; gestió dels comptes privilegiats (PAM); revisions periòdiques d'accés.",
        ],
        refs: [{ law: "ens", articles: ["17", "20"] }],
      },
      {
        points: [
          "Bastionat (hardening): eliminar serveis i comptes innecessaris, configuració segura segons guies (CCN-STIC, CIS Benchmarks) i actualitzacions.",
          "Gestió de vulnerabilitats: inventari, escaneig, priorització (CVSS i explotació activa), aplicació de pegats i verificació. Identificadors CVE.",
          "EDR o XDR: detecció i resposta al lloc de treball, amb comportament i telemetria. Va més enllà de l'antivirus de signatures.",
          "SIEM: correlaciona esdeveniments de moltes fonts i genera alertes. SOC: equip que vigila les 24 hores, analitza i respon. SOAR: automatitza la resposta.",
        ],
      },
      {
        points: [
          "Cicle de resposta (NIST SP 800-61): preparació; detecció i anàlisi; contenció, erradicació i recuperació; i activitat posterior a l'incident (lliçons apreses).",
          "Classificació i prioritat: tipus d'incident i nivell de perillositat i d'impacte, segons la guia CCN-STIC 817.",
          "Notificació: al CCN-CERT (sector públic, art. 33 de l'ENS); a INCIBE-CERT (ciutadans i empreses); a l'AEPD en 72 hores si hi ha dades personals afectades. La normativa NIS2 imposa terminis d'alerta primerenca de 24 hores i de notificació de 72 hores.",
          "Comunicació interna i externa coordinada, amb un portaveu, i informe final.",
        ],
        refs: [{ law: "ens", articles: ["25", "33"] }],
      },
      {
        points: [
          "Principis forenses: no alterar l'evidència, documentar-ho tot i treballar sobre còpies verificades.",
          "Ordre de volatilitat (RFC 3227): primer registres i memòria cau, després la RAM, l'estat de la xarxa i els processos, els discos i, finalment, els suports d'arxiu.",
          "Adquisició: còpia bit a bit (imatge) amb bloquejador d'escriptura i càlcul de resums (hash SHA-256) de l'original i de la còpia per demostrar que són idèntiques.",
          "Cadena de custòdia: registre de qui ha tingut l'evidència, quan, on i què n'ha fet, perquè sigui admissible en un judici.",
          "Anàlisi: línia de temps, artefactes del sistema, registres i memòria. Informe pericial clar i reproduïble. Norma ISO/IEC 27037.",
        ],
      },
    ],
  },
  "b2-t14": {
    idea: "Què es pot fer amb el programari segons la seva llicència: llibertats del programari lliure, llicències amb copyleft (GPL, LGPL, AGPL) o permissives (MIT, BSD, Apache) i compatibilitat entre elles, models propietaris i de subscripció, i la protecció legal dels programes a la Llei de propietat intel·lectual.",
    parts: [
      {
        points: [
          "Programari lliure (Free Software Foundation), quatre llibertats: 0, executar-lo amb qualsevol propòsit; 1, estudiar-ne el funcionament i modificar-lo (requereix accés al codi font); 2, redistribuir-ne còpies; 3, distribuir-ne versions modificades.",
          "Codi obert (Open Source Initiative): definició de 10 criteris, centrada en el model de desenvolupament. A la pràctica, les llicències són gairebé les mateixes.",
          "Models de desenvolupament: catedral i basar (Raymond), comunitats i fundacions (Apache, Linux, Eclipse) i obert amb empresa al darrere (open core).",
          "Freeware (gratuït però sense codi) i shareware (prova) no són programari lliure.",
        ],
      },
      {
        points: [
          "Copyleft fort, GPL: les obres derivades que es distribueixen han de mantenir la GPL. GPLv3 afegeix protecció de patents i limita la «tivoització».",
          "Copyleft feble, LGPL: es pot enllaçar la biblioteca des de programari propietari, però les modificacions de la biblioteca s'han de publicar. MPL: copyleft per fitxer.",
          "AGPL: com la GPL, però també obliga a oferir el codi a qui fa servir el programa a través de la xarxa (SaaS).",
          "Permissives: MIT i BSD demanen només mantenir l'avís d'autoria. Apache 2.0 hi afegeix una llicència expressa de patents i l'avís de canvis.",
          "Compatibilitat: es pot incorporar codi permissiu dins de projectes GPL, però no a l'inrevés. Apache 2.0 és compatible amb GPLv3, però no amb GPLv2. EUPL: llicència de la UE amb copyleft, compatible amb moltes altres i recomanada per a l'Administració.",
        ],
      },
      {
        points: [
          "Llicència propietària (EULA): es cedeix el dret d'ús, no el codi, amb restriccions de còpia, modificació i enginyeria inversa.",
          "Mètriques de llicenciament: per usuari, per dispositiu, per nucli o processador, per servidor, concurrents o per volum (enterprise agreements).",
          "Subscripció i SaaS: pagament periòdic que inclou les actualitzacions i el suport. Si es deixa de pagar, es perd l'ús. Cal pactar la portabilitat i la reversibilitat de les dades.",
          "Contractació pública: condicions de llicència, auditories del fabricant i risc de dependència d'un proveïdor.",
        ],
      },
      {
        points: [
          "A Espanya, els programes d'ordinador es protegeixen com a obres literàries pel dret d'autor (Text refós de la Llei de propietat intel·lectual, arts. 95 a 104; Directiva 2009/24/CE). Per si mateixos no són patentables, tret que formin part d'una invenció tècnica.",
          "Inclou el codi font, el codi objecte, la documentació preparatòria i els manuals. No protegeix les idees ni els principis subjacents.",
          "Programes creats per personal assalariat en l'exercici de les seves funcions: els drets d'explotació corresponen a l'ocupador, llevat de pacte en contra.",
          "Excepcions: còpia de seguretat, correcció d'errors per a l'ús legítim, observació del funcionament i descompilació per aconseguir la interoperabilitat, amb límits.",
        ],
      },
      {
        points: [
          "DRM (gestió de drets digitals): mesures tecnològiques que controlen l'ús, la còpia o la reproducció. La llei en prohibeix l'elusió.",
          "Gestió d'actius de programari (SAM, ISO/IEC 19770): inventari del programari instal·lat i de les llicències, conciliació, optimització i preparació per a auditories dels fabricants.",
          "SBOM (llista de materials del programari): inventari de components i llicències. És clau per a la seguretat de la cadena de subministrament i per al compliment de llicències (formats SPDX i CycloneDX).",
        ],
      },
    ],
  },
  "b2-t15": {
    idea: "Abans de començar un projecte cal saber si és viable i si val la pena (costos, TCO, VAN). Després s'ha de planificar (EDT, estimació, cronograma, camí crític, pressupost) i controlar (valor guanyat, desviacions i canvis).",
    parts: [
      {
        points: [
          "Viabilitat tècnica: es pot fer amb la tecnologia i el coneixement disponibles.",
          "Viabilitat econòmica: els beneficis superen els costos (anàlisi cost-benefici).",
          "Viabilitat operativa: l'organització la pot adoptar i fer-la servir (persones, processos, canvi).",
          "Viabilitat jurídica: compleix la normativa (contractació, protecció de dades, ENS, accessibilitat). També es pot analitzar la viabilitat temporal i la política.",
          "A Métrica v3, l'estudi de viabilitat del sistema (EVS) és el primer procés i proposa alternatives de solució.",
        ],
      },
      {
        points: [
          "TCO (cost total de propietat): adquisició, implantació, llicències, maquinari, operació, manteniment, formació, suport i retirada al llarg de tota la vida útil.",
          "Costos directes (imputables al projecte: personal, llicències) i indirectes (estructura, instal·lacions, gestió). També n'hi ha de fixos i variables.",
          "ROI = (benefici − inversió) / inversió. Període de retorn (payback): temps que cal per recuperar la inversió.",
          "VAN (valor actual net): suma dels fluxos de caixa futurs descomptats a la taxa de descompte, menys la inversió inicial. Si és positiu, el projecte crea valor. TIR: taxa de descompte que fa el VAN igual a zero.",
        ],
      },
      {
        points: [
          "EDT o WBS (estructura de descomposició del treball): divisió jeràrquica dels lliurables fins a paquets de treball gestionables. Regla del 100 %.",
          "Estimació: analògica, paramètrica (punts de funció, COCOMO II), de tres punts (PERT: (O + 4M + P) / 6) i judici d'experts o Planning Poker en àgil.",
          "Cronograma: activitats, dependències (fi-inici, inici-inici, fi-fi i inici-fi), durades i fites. Representació en diagrama de Gantt.",
        ],
      },
      {
        points: [
          "Camí crític (CPM): la seqüència més llarga d'activitats dependents, que determina la durada mínima del projecte. Les activitats crítiques tenen marge zero; si una es retarda, es retarda tot el projecte.",
          "Marge total: quant es pot retardar una activitat sense endarrerir el projecte. Marge lliure: sense endarrerir la següent activitat.",
          "Recursos: anivellament (es respecten els límits de recursos encara que s'allargui el projecte) i compressió (crashing, afegint recursos; fast tracking, solapant activitats).",
          "Pressupost: suma dels costos estimats més reserves de contingència. La línia base (abast, temps i cost aprovats) és la referència per controlar.",
        ],
      },
      {
        points: [
          "Valor guanyat (EVM): PV (valor planificat), EV (valor guanyat, el que s'ha fet valorat al pressupost) i AC (cost real).",
          "Desviacions: CV = EV − AC (si és negativa, hi ha sobrecost); SV = EV − PV (si és negativa, hi ha retard). Índexs: CPI = EV / AC i SPI = EV / PV (per sota d'1, malament).",
          "Previsions: EAC (estimació a la conclusió) = BAC / CPI si la tendència es manté. ETC: el que falta per gastar.",
          "Control integrat de canvis: sol·licitud, anàlisi d'impacte, aprovació per un comitè de canvis i actualització de la línia base. Evita el creixement descontrolat de l'abast (scope creep).",
        ],
      },
    ],
  },
  "b2-t16": {
    idea: "Com es gestiona la informació no estructurada: gestors de continguts i documentals amb metadades i cicle de vida, l'expedient electrònic i el seu arxiu, els fluxos de treball, la publicació (RSS i Atom), la cerca (indexació, robots i SEO) i les eines col·laboratives.",
    parts: [
      {
        points: [
          "ECM (gestió de continguts empresarials): capturar, gestionar, emmagatzemar, preservar i lliurar tots els continguts de l'organització. CMS: gestor de continguts web (Drupal, WordPress).",
          "Metadades: dades sobre les dades. Poden ser descriptives (Dublin Core: títol, autor, data, matèria), estructurals, administratives i de preservació. A l'Administració, l'esquema e-EMGDE.",
          "Taxonomies (classificació jeràrquica), tesaurus (relacions entre termes) i ontologies (semàntica formal, en OWL o RDF).",
          "Cicle de vida del contingut: creació, revisió, aprovació, publicació, actualització, arxiu i eliminació.",
        ],
      },
      {
        points: [
          "Gestió documental: control de versions (check-in i check-out), seguretat, cerca i traçabilitat.",
          "Expedient electrònic (LPAC art. 70 i NTI): conjunt ordenat de documents amb un índex electrònic signat que en garanteix la integritat, i amb metadades.",
          "Política de gestió de documents electrònics: quadre de classificació, calendari de conservació (valoració i dictamen) i accés.",
          "Retenció i eliminació segons el valor administratiu, legal o històric dels documents. Formats de preservació: PDF/A i XML. ISO 15489 (gestió de documents) i ISO 14721 o OAIS (arxiu de preservació).",
        ],
        refs: [{ law: "lpac", articles: ["17", "70"] }, { law: "eni", articles: ["21"] }],
      },
      {
        points: [
          "Workflow: automatitza la circulació de tasques i documents entre persones i sistemes segons unes regles (circuits de signatura, aprovacions).",
          "BPM (gestió de processos de negoci): modelar, executar, mesurar i millorar processos. Notació BPMN 2.0: esdeveniments, activitats, passarel·les i carrils.",
          "RPA (automatització robòtica de processos): robots de programari que imiten les accions d'una persona davant d'una interfície.",
          "Beneficis: rapidesa, traçabilitat, menys errors i indicadors de temps per tasca.",
        ],
      },
      {
        points: [
          "Sindicació: publicar canals (feeds) amb les novetats perquè altres aplicacions o lectors les rebin automàticament.",
          "RSS (Really Simple Syndication, versió 2.0) i Atom (RFC 4287, estàndard de l'IETF, amb un protocol de publicació, AtomPub). Tots dos són XML.",
          "Publicació multicanal: un contingut únic (CMS headless o desacoblat, amb API) que es publica en web, apps, xarxes i butlletins.",
        ],
      },
      {
        points: [
          "Robots o spiders (aranyes): recorren la web seguint enllaços i descarreguen pàgines per indexar-les.",
          "robots.txt indica quines rutes no s'han de rastrejar (no és una mesura de seguretat). El sitemap.xml llista les URL. Les metaetiquetes robots (noindex, nofollow) controlen la indexació de cada pàgina.",
          "Índex invertit: per a cada terme, la llista de documents on apareix. Rànquing per TF-IDF o BM25 i per enllaços (PageRank). Motors: Elasticsearch, OpenSearch i Solr (basats en Lucene).",
          "Mètriques de recuperació: precisió (part dels resultats que són rellevants) i exhaustivitat o recall (part dels documents rellevants que s'han trobat).",
          "SEO: contingut de qualitat, HTML semàntic, títols i descripcions, URL netes, rendiment, adaptació a mòbils i dades estructurades (schema.org).",
        ],
      },
      {
        points: [
          "Eines col·laboratives: correu, calendaris compartits, missatgeria i xat d'equip, videoconferència, edició simultània de documents i espais de projecte.",
          "Wikis: edició col·laborativa amb historial de versions (MediaWiki, Confluence). Són útils per a bases de coneixement internes.",
          "Xarxes socials: externes (comunicació institucional, amb guies d'ús a l'Administració) i corporatives (comunitats de pràctica).",
          "Riscos: fuites d'informació, ús de serveis no autoritzats (shadow IT) i protecció de dades. Al núvol, cal complir l'ENS.",
        ],
      },
    ],
  },
  "b2-t17": {
    idea: "Fonaments de la intel·ligència artificial: des de la simbòlica fins a l'aprenentatge profund i els LLM, com s'entrena i s'avalua un model (sobreajust, mètriques) i els riscos que porten a l'ús responsable i al Reglament europeu d'IA.",
    parts: [
      {
        points: [
          "IA simbòlica: coneixement explícit en regles i lògica (sistemes experts amb base de coneixement i motor d'inferència). És explicable però rígida.",
          "Aprenentatge automàtic (machine learning): els models aprenen patrons a partir de dades en lloc de programar-ne les regles.",
          "Aprenentatge profund (deep learning): xarxes neuronals amb moltes capes. Les xarxes convolucionals (CNN) s'usen per a imatges, les recurrents (RNN, LSTM) per a seqüències i els transformers (mecanisme d'atenció) per al llenguatge i ara per a gairebé tot.",
          "Relació: l'aprenentatge profund és un subconjunt de l'aprenentatge automàtic, que és un subconjunt de la IA.",
        ],
      },
      {
        points: [
          "Supervisat: dades etiquetades. Classificació (resultat discret: arbres de decisió, regressió logística, SVM, random forest) i regressió (resultat continu: regressió lineal).",
          "No supervisat: sense etiquetes. Agrupament o clustering (k-means, DBSCAN, jeràrquic), reducció de dimensionalitat (PCA) i regles d'associació (Apriori).",
          "Per reforç: un agent aprèn per assaig i error maximitzant una recompensa (Q-learning). S'usa en jocs i robòtica i, amb retroacció humana (RLHF), per ajustar els LLM.",
          "Semisupervisat i autosupervisat: el model s'entrena amb una tasca generada a partir de les mateixes dades, com predir la paraula següent en els LLM.",
        ],
      },
      {
        points: [
          "Divisió de dades: entrenament, validació (per ajustar els hiperparàmetres) i prova (per a l'avaluació final). Validació creuada amb k particions (k-fold).",
          "Sobreajust (overfitting): el model memoritza l'entrenament i generalitza malament. Remeis: més dades, regularització (L1, L2, dropout), aturada anticipada i models més simples. Subajust: el model és massa simple.",
          "Mètriques de classificació, a partir de la matriu de confusió: exactitud (accuracy), precisió = VP / (VP + FP), exhaustivitat o recall = VP / (VP + FN), F1 (mitjana harmònica de totes dues) i AUC-ROC.",
          "Mètriques de regressió: MAE, MSE, RMSE i R². Amb classes desequilibrades, l'exactitud enganya; cal mirar la precisió i l'exhaustivitat.",
        ],
      },
      {
        points: [
          "NLP (processament del llenguatge natural): classificació de textos, extracció d'entitats, traducció, resum, anàlisi de sentiment i chatbots.",
          "Visió per computador: classificació d'imatges, detecció d'objectes, segmentació, OCR i reconeixement facial.",
          "Sistemes de recomanació: filtratge col·laboratiu (usuaris semblants), basat en contingut o híbrid.",
          "IA generativa: GAN, models de difusió (imatges) i LLM (grans models de llenguatge basats en transformers). Conceptes: preentrenament i ajust fi, prompt, finestra de context, al·lucinacions i RAG (generació augmentada amb recuperació de documents propis).",
        ],
      },
      {
        points: [
          "Biaix: dades poc representatives o històricament discriminatòries que generen resultats injustos. Cal auditar-ne l'equitat.",
          "Explicabilitat (XAI): entendre per què un model decideix (LIME, SHAP). És clau quan afecta drets, i l'RGPD en dona dret (art. 22).",
          "Privacitat: minimització, anonimització, privacitat diferencial i aprenentatge federat.",
          "Robustesa: exemples adversaris, enverinament de dades i injecció de prompts.",
          "Ús responsable: supervisió humana, transparència, traçabilitat i avaluació d'impacte. Principis del grup d'experts d'alt nivell de la UE per a una IA fiable.",
        ],
      },
      {
        points: [
          "Governança organitzativa: inventari de sistemes d'IA, classificació per risc, responsables, avaluació abans del desplegament i seguiment.",
          "El Reglament (UE) 2024/1689 classifica els sistemes en risc inacceptable (prohibit), alt risc (requisits estrictes), risc limitat (transparència) i risc mínim. Es detalla al tema 7 del bloc 1.",
          "Normes de suport: ISO/IEC 42001 (sistema de gestió de la IA) i ISO/IEC 23894 (gestió del risc de la IA).",
          "A Espanya: AESIA com a autoritat de supervisió i Estratègia d'Intel·ligència Artificial 2024. A l'Administració, l'avaluació d'impacte en drets fonamentals és obligatòria per als sistemes d'alt risc.",
        ],
        refs: [{ law: "ia", articles: ["5", "6", "27", "50"] }],
      },
    ],
  },
};
