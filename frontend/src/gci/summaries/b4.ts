import type { TopicSummary } from "./types";

// Bloc 4 · Sistemes i comunicacions.
export const B4: Record<string, TopicSummary> = {
  "b4-t1": {
    idea: "L'administrador de sistemes manté els servidors segurs, actualitzats i observables: instal·lació i arrencada, usuaris i serveis, sistemes de fitxers, paquets i pegats, monitoratge i resolució d'incidències, i bastionat amb còpies de la configuració.",
    parts: [
      {
        points: [
          "Instal·lació desatesa i repetible: plantilles, Kickstart o preseed (Linux), WDS o MDT i fitxers de resposta (Windows), imatges daurades i arrencada per xarxa (PXE).",
          "Arrencada: UEFI amb Secure Boot, carregador d'arrencada (GRUB), nucli, initramfs i systemd (amb targets) o el procés d'arrencada de Windows.",
          "Configuració inicial: xarxa, nom de la màquina, hora (NTP), DNS, integració al directori, agents de monitoratge i còpia de seguretat.",
          "Actualització: versions amb suport (LTS), finestres de manteniment i proves en preproducció.",
        ],
      },
      {
        points: [
          "Usuaris i grups locals o de directori (LDAP o Active Directory), comptes de servei sense inici de sessió interactiu i accés privilegiat amb sudo o Run as.",
          "Permisos de fitxers i ACL, amb el principi del mínim privilegi.",
          "Serveis: arrencar, aturar i habilitar (systemctl, consola de serveis), dependències i reinici automàtic en cas de fallada.",
          "Processos: monitoratge (ps, top, htop, Gestor de tasques), prioritats (nice) i senyals (kill).",
        ],
      },
      {
        points: [
          "Sistemes de fitxers: ext4, XFS i Btrfs (Linux), NTFS i ReFS (Windows). Muntatge (/etc/fstab) i punts de muntatge.",
          "LVM: volums físics, grups de volums i volums lògics. Permet redimensionar i fer instantànies. Espais d'emmagatzematge a Windows.",
          "Quotes d'usuari o de grup per limitar l'espai. Límits tous i durs.",
          "Dispositius: discos, particions (MBR o GPT), RAID per programari (mdadm) i noms persistents (UUID).",
        ],
      },
      {
        points: [
          "Gestors de paquets amb repositoris signats: apt, dnf, zypper, winget i Chocolatey. Repositoris interns (mirror) per controlar versions.",
          "Pegats: inventari, avaluació de la criticitat (CVSS i avisos dels fabricants), proves, desplegament per anells i verificació. WSUS o Intune a Windows; Satellite o Landscape a Linux.",
          "Inventari de maquinari i programari (CMDB, agents de descoberta).",
          "Automatització: scripts (bash, PowerShell), gestió de configuració (Ansible, Puppet, DSC) i tasques programades (cron, systemd timers).",
        ],
      },
      {
        points: [
          "Registres: journald, rsyslog i el Visor d'esdeveniments, centralitzats en un SIEM o en una plataforma de registres (ELK, Graylog). Sincronització horària per poder correlacionar-los.",
          "Monitoratge: disponibilitat i rendiment (CPU, memòria, disc, xarxa) amb eines com Zabbix, Nagios o Prometheus amb Grafana. Alertes amb llindars.",
          "Rendiment: el mètode USE (utilització, saturació i errors) per a cada recurs. Eines: vmstat, iostat, sar, perf i Monitor de rendiment.",
          "Resolució d'incidències: reproduir, aïllar, consultar registres, formular hipòtesis, provar la solució i documentar-la a la base de coneixement.",
        ],
      },
      {
        points: [
          "Bastionat: desactivar serveis i ports innecessaris, eliminar programari sobrant, polítiques de contrasenyes, SSH sense root i amb claus, tallafocs local i SELinux o AppArmor.",
          "Guies de referència: CCN-STIC (sèries 500 i 600 per a sistemes concrets), CIS Benchmarks i les eines CLARA o el bastionat automatitzat.",
          "Còpies de configuració: fitxers de configuració versionats (Git, etckeeper), configuració com a codi i còpia de seguretat de la configuració de l'equip de xarxa.",
          "Comprovació de la integritat de fitxers crítics (AIDE, Tripwire) i auditoria (auditd).",
        ],
        refs: [{ law: "ens", articles: ["21"] }],
      },
    ],
  },
  "b4-t2": {
    idea: "L'administrador de bases de dades (DBA) garanteix la disponibilitat, la integritat, la seguretat i el rendiment del SGBD: instal·lació i paràmetres, seguretat i auditoria, estructures internes, còpies i recuperació, replicació i alta disponibilitat, i optimització de consultes.",
    parts: [
      {
        points: [
          "Instància: els processos i la memòria del SGBD en execució. Base de dades: els fitxers de dades. A Oracle, una instància munta una base de dades; a PostgreSQL, un clúster conté diverses bases de dades.",
          "Esquema: conjunt d'objectes (taules, vistes, procediments) d'un propietari o d'un espai de noms.",
          "Paràmetres de memòria, connexions i registre (init.ora o spfile, postgresql.conf, my.cnf). S'ajusten segons la càrrega.",
          "Instal·lació: separar els discos de dades, registres i còpies; usuari de sistema dedicat; versió amb suport.",
        ],
      },
      {
        points: [
          "Usuaris i rols, amb privilegis de sistema (crear objectes) i sobre objectes (SELECT o UPDATE sobre una taula). Es concedeixen amb GRANT i es revoquen amb REVOKE.",
          "Principi del mínim privilegi: les aplicacions es connecten amb usuaris sense privilegis de DBA i amb accés només als objectes que necessiten.",
          "Auditoria: registrar els accessos i les operacions sensibles (inicis de sessió, canvis d'estructura, accés a dades protegides).",
          "Protecció de dades: xifratge en repòs (TDE) i en trànsit (TLS), emmascarament de dades per a entorns de prova i seguretat a nivell de fila.",
        ],
      },
      {
        points: [
          "Fitxers de dades organitzats en espais de taules (tablespaces), segments, extensions i blocs o pàgines.",
          "Memòria: memòria cau de blocs (buffer cache o shared buffers), àrea de consultes compartides i memòria per sessió per a ordenacions.",
          "Processos o fils: escriptura de dades, escriptura del registre, punts de control i processos en segon pla (com autovacuum a PostgreSQL).",
          "Registre de transaccions (redo log o WAL): guarda tots els canvis abans d'escriure'ls a les dades. Permet la recuperació després d'una fallada i la recuperació a un moment concret.",
        ],
      },
      {
        points: [
          "Còpia física (fitxers de dades, en calent o en fred, completa o incremental: RMAN, pg_basebackup) o lògica (exportació d'objectes i dades: pg_dump, mysqldump, Data Pump).",
          "Recuperació puntual (PITR): restaurar la darrera còpia física i aplicar els registres arxivats fins a un instant concret, per exemple just abans d'un esborrat erroni.",
          "Cal arxivar els registres de transaccions de manera contínua i guardar les còpies fora del servidor.",
          "Provar periòdicament la restauració i mesurar-ne el temps davant el RTO.",
        ],
      },
      {
        points: [
          "Replicació física (en streaming, a nivell de bloc o de registre) o lògica (a nivell de fila o de transacció).",
          "Síncrona (sense pèrdua de dades, però amb més latència) o asíncrona (més ràpida, amb un possible desfasament).",
          "Alta disponibilitat: primari i rèpliques amb commutació per error (failover) automàtica (Data Guard, Always On, Patroni). Clústers de disc compartit (Oracle RAC).",
          "Actualització de versió amb el mínim temps d'aturada (replicació lògica o rolling upgrade) i amb un pla de marxa enrere.",
        ],
      },
      {
        points: [
          "Monitoratge: sessions, bloquejos, esperes, ús de memòria cau, creixement de l'espai i consultes més costoses.",
          "Pla d'execució (EXPLAIN): mètode d'accés (escaneig complet o per índex), ordre i algorisme de combinació (nested loops, hash join, merge join) i cardinalitats estimades.",
          "Optimització: índexs adequats, estadístiques actualitzades, reescriptura de consultes, particionament i evitar funcions sobre columnes indexades.",
          "Manteniment: recalcular estadístiques, reconstruir índexs fragmentats i fer VACUUM a PostgreSQL.",
        ],
      },
    ],
  },
  "b4-t3": {
    idea: "Mantenir els serveis i poder recuperar-los: tipus de manteniment, inventari i procediments, gestió d'incidències amb prioritats i escalat, estratègies de còpia (3-2-1; completa, incremental i diferencial), objectius RPO i RTO i proves de restauració.",
    parts: [
      {
        points: [
          "Correctiu: reparar quan falla. Preventiu: actuacions planificades per evitar fallades (substitucions periòdiques, neteja, actualitzacions).",
          "Predictiu: actuar segons l'estat real mesurat (SMART dels discos, temperatura, tendències). Evolutiu: incorporar millores i noves capacitats.",
          "En programari, els tipus de manteniment correctiu, adaptatiu, perfectiu i preventiu es detallen al tema 8 del bloc 3.",
          "Contractes de manteniment amb nivells de servei: temps de resposta i de resolució, horaris i penalitzacions.",
        ],
      },
      {
        points: [
          "Inventari d'actius: maquinari, programari, llicències, ubicació, responsable i estat, enllaçat amb la CMDB.",
          "Garanties i contractes de suport, amb dates de venciment i de fi de vida del producte (EOL i EOS).",
          "Estoc de recanvis crítics per reduir el temps de reparació.",
          "Procediments documentats (guies d'actuació o runbooks), calendari de manteniment i registre d'intervencions.",
        ],
      },
      {
        points: [
          "Incidència (ITIL): interrupció no planificada o reducció de la qualitat d'un servei. Problema: la causa d'una o més incidències. Petició de servei: sol·licitud estàndard que no és una avaria.",
          "Cicle: registre, classificació (categoria), priorització, diagnòstic, escalat, resolució, tancament i comunicació a l'usuari.",
          "Prioritat = impacte × urgència, sovint amb una matriu de 3 × 3 que dona prioritats de P1 a P5.",
          "Escalat funcional (a un nivell de suport més especialitzat) i jeràrquic (a la direcció). Incidències greus amb un procediment específic.",
          "Gestió de problemes: anàlisi de la causa arrel (cinc perquès, diagrama d'Ishikawa) i base de dades d'errors coneguts amb solucions provisionals.",
        ],
      },
      {
        points: [
          "Regla 3-2-1: tres còpies de les dades, en dos suports diferents i una fora de les instal·lacions. Variants 3-2-1-1-0: una còpia fora de línia o immutable i zero errors en la verificació.",
          "Completa: copia totes les dades. És la més lenta de fer i la més ràpida de restaurar.",
          "Incremental: copia el que ha canviat des de l'última còpia de qualsevol tipus. És la més ràpida de fer, però per restaurar cal la completa i totes les incrementals.",
          "Diferencial: copia el que ha canviat des de l'última completa. Per restaurar cal la completa i l'última diferencial.",
          "Esquemes de rotació (avi-pare-fill o GFS) i còpia incremental perpètua amb còpies completes sintètiques.",
        ],
      },
      {
        points: [
          "RPO (objectiu de punt de recuperació): la quantitat màxima de dades, mesurada en temps, que s'accepta perdre. Determina la freqüència de les còpies o de la replicació.",
          "RTO (objectiu de temps de recuperació): el temps màxim per restablir el servei. Determina la tecnologia i els procediments.",
          "Retenció: quant de temps es guarden les còpies, segons requisits legals i de negoci. Es destrueixen de manera segura quan vencen.",
          "Xifratge de les còpies, amb una gestió de claus separada.",
          "Còpia immutable (WORM, bloqueig d'objectes) o desconnectada (air gap): és la defensa principal contra el ransomware, que intenta esborrar les còpies.",
        ],
      },
      {
        points: [
          "Una còpia que no s'ha restaurat mai no és una còpia fiable: cal provar la restauració periòdicament.",
          "Proves: restaurar fitxers concrets, sistemes complets i bases de dades en un entorn aïllat, i mesurar el temps davant el RTO.",
          "Verificació automàtica de la integritat (sumes de control) i informes de l'estat de les còpies.",
          "Procediments documentats i provats de recuperació davant desastres, integrats al pla de continuïtat (tema 6 d'aquest bloc).",
        ],
        refs: [{ law: "ens", articles: ["26"] }],
      },
    ],
  },
  "b4-t4": {
    idea: "Saber què tens i com es comporta: gestió de la configuració (CMDB) i dels canvis i versions, automatització i infraestructura com a codi, observabilitat (mètriques, registres i traces), anàlisi del rendiment i planificació de la capacitat.",
    parts: [
      {
        points: [
          "CMDB (base de dades de gestió de la configuració): registre dels elements de configuració (CI) i de les seves relacions (aquest servei depèn d'aquest servidor, que depèn d'aquesta xarxa).",
          "Elements de configuració: maquinari, programari, serveis, documentació i contractes, amb atributs i estat.",
          "Línia base: configuració aprovada en un moment determinat, que serveix de referència per comparar i per tornar-hi.",
          "Descoberta automàtica i auditories periòdiques perquè la CMDB reflecteixi la realitat. Si no està al dia, no és útil per analitzar l'impacte.",
        ],
      },
      {
        points: [
          "Gestió de canvis (ITIL, habilitació de canvis): sol·licitud, avaluació de l'impacte i el risc, aprovació (pel comitè de canvis o CAB, o automàtica), planificació, implantació i revisió.",
          "Tipus: estàndard (preaprovat i de baix risc), normal (necessita avaluació) i d'emergència (procediment accelerat).",
          "Gestió de versions i desplegament: agrupar canvis en versions (releases), provar-les i desplegar-les de manera controlada amb pla de marxa enrere.",
          "Traçabilitat: cada canvi vinculat a la petició, als elements de configuració afectats, a les proves i a les aprovacions.",
        ],
      },
      {
        points: [
          "Automatitzar elimina errors manuals, accelera i fa els processos repetibles i auditables.",
          "Orquestració: coordinar diverses tasques automatitzades en un flux (aprovisionament complet d'un servei, Kubernetes, Ansible Tower o AWX).",
          "Infraestructura com a codi: Terraform, Ansible, Pulumi o CloudFormation, amb el codi versionat i revisat.",
          "Detecció de deriva (drift): diferències entre l'estat real i el definit al codi.",
        ],
      },
      {
        points: [
          "Mètriques: valors numèrics en sèries temporals (CPU, latència, peticions per segon), amb Prometheus.",
          "Registres (logs): esdeveniments amb context, preferiblement estructurats en JSON i centralitzats.",
          "Traces distribuïdes: el recorregut d'una petició per diversos serveis (OpenTelemetry, Jaeger).",
          "Alertes: llindars estàtics o dinàmics, sobre símptomes que afecten l'usuari i sobre objectius de nivell de servei (SLO), evitant la fatiga d'alertes.",
          "Senyals daurats (SRE): latència, trànsit, errors i saturació.",
        ],
      },
      {
        points: [
          "Coll d'ampolla: el recurs que limita el rendiment global (CPU, memòria, disc, xarxa o bloquejos de la base de dades).",
          "Benchmarking: mesurar amb proves estàndard o pròpies per comparar configuracions o productes (SPEC, TPC).",
          "Ajust (tuning): canviar paràmetres, índexs, memòria cau o codi i mesurar l'efecte, d'un en un.",
          "Proves de càrrega i d'estrès per conèixer el límit del sistema abans que el trobin els usuaris.",
        ],
      },
      {
        points: [
          "Gestió de la capacitat (ITIL): assegurar que la capacitat cobreixi la demanda actual i futura amb un cost raonable.",
          "Nivells: capacitat de negoci (la demanda prevista), de servei i de components.",
          "Anàlisi de tendències de l'ús històric, models de previsió i simulacions per escenaris.",
          "Pla de capacitat: previsions, accions (ampliar, optimitzar, escalar al núvol) i calendari. Al núvol, autoescalat i control de costos (FinOps).",
        ],
      },
    ],
  },
  "b4-t5": {
    idea: "Tecnologies d'emmagatzematge i com triar-les: suports (discos, SSD) i RAID, arquitectures (DAS, NAS, SAN, objectes), protocols, operacions de volums (snapshots, rèpliques) i tècniques d'eficiència (thin provisioning, deduplicació, compressió, nivells), amb la gestió de la capacitat.",
    parts: [
      {
        points: [
          "HDD: plats magnètics, accés mecànic i molta capacitat a baix cost. SSD: memòria flaix, sense parts mòbils, molt més IOPS i menys latència; amb interfície NVMe, encara més ràpids.",
          "Mètriques: IOPS (operacions per segon), throughput (MB/s), latència i endurança dels SSD (DWPD o TBW).",
          "RAID 0 (repartiment o striping, sense redundància), RAID 1 (mirall), RAID 5 (paritat distribuïda, suporta la fallada d'un disc), RAID 6 (doble paritat, en suporta dues) i RAID 10 (mirall més repartiment).",
          "Capacitat útil amb n discos: RAID 5, n − 1; RAID 6, n − 2; RAID 1 i 10, la meitat. El RAID no substitueix la còpia de seguretat.",
          "Controladores amb memòria cau d'escriptura protegida per bateria, discos de reserva (hot spare) i reconstrucció.",
        ],
      },
      {
        points: [
          "DAS (emmagatzematge connectat directament): discos dins o connectats a un servidor. És simple, però no es comparteix.",
          "NAS (emmagatzematge connectat a la xarxa): servidor de fitxers que comparteix a nivell de fitxer per xarxa IP (NFS, SMB).",
          "SAN (xarxa d'àrea d'emmagatzematge): xarxa dedicada que dona accés a nivell de bloc (els servidors hi veuen discos). Fibre Channel o iSCSI.",
          "Emmagatzematge d'objectes: objectes amb identificador i metadades en un espai pla, accessibles per API HTTP (S3). Escala molt i és ideal per a còpies, arxius i dades no estructurades.",
          "Emmagatzematge definit per programari i hiperconvergència (Ceph, vSAN): discos dels servidors agrupats per programari.",
        ],
      },
      {
        points: [
          "Interfícies de disc: SATA (equips de consum i servidors d'entrada), SAS (servidors, amb doble port i més fiabilitat) i NVMe (SSD sobre PCIe).",
          "SCSI: conjunt d'ordres de bloc que fan servir SAS, Fibre Channel i iSCSI.",
          "Fibre Channel: xarxa SAN dedicada i de baixa latència, amb commutadors, zonificació i noms WWN. FCoE l'encapsula sobre Ethernet.",
          "iSCSI: SCSI sobre TCP/IP; iniciador (servidor) i destí (cabina). NVMe-oF porta NVMe per xarxa.",
          "Fitxers: NFS (Unix i Linux, versions 3 i 4) i SMB o CIFS (Windows, versió 3 amb xifratge). Objectes: S3 com a estàndard de facto.",
        ],
      },
      {
        points: [
          "LUN: unitat lògica de bloc que una cabina presenta a un servidor. Emmascarament de LUN i zonificació per controlar qui veu què.",
          "Volums: agrupacions lògiques d'espai sobre grups de discos.",
          "Snapshot (instantània): còpia d'un instant concret, ràpida i amb poc espai gràcies a la còpia en escriptura o la redirecció en escriptura. No substitueix la còpia de seguretat perquè depèn del volum original.",
          "Clonació: còpia completa i escrivible d'un volum, útil per a entorns de prova.",
          "Replicació entre cabines: síncrona (sense pèrdua, a distàncies curtes) o asíncrona (a llarga distància, amb un RPO més gran que zero).",
        ],
      },
      {
        points: [
          "Aprovisionament prim (thin provisioning): s'assigna espai real només quan s'escriu. Permet sobresubscriure la capacitat, però cal vigilar que no s'esgoti.",
          "Deduplicació: guardar una sola vegada els blocs repetits. Molt eficaç en còpies de seguretat i en entorns de màquines virtuals.",
          "Compressió: reduir la mida de les dades. Totes dues tècniques es poden aplicar en línia (inline) o després de l'escriptura (post-process).",
          "Emmagatzematge per nivells (tiering): moure automàticament les dades entre nivells ràpids i cars (SSD) i lents i barats (HDD, objectes, núvol) segons l'ús. Dades calentes, tèbies i fredes.",
        ],
      },
      {
        points: [
          "Virtualització de l'emmagatzematge: una capa que agrupa cabines diverses i les presenta com un recurs únic.",
          "Monitoratge: capacitat usada i lliure, rendiment (IOPS, latència), estat dels discos i errors de les rutes (multipath).",
          "Gestió de la capacitat: tendències de creixement, llindars d'alerta, previsió de compres i depuració de dades obsoletes.",
          "Polítiques de cicle de vida de les dades: retenció, arxivament i eliminació segura.",
        ],
      },
    ],
  },
  "b4-t6": {
    idea: "Un centre de processament de dades (CPD) resilient: infraestructura física (espai, energia, clima), nivells de redundància (Tier), virtualització i consolidació, alta disponibilitat amb clústers i balanceig, i continuïtat del negoci amb pla de recuperació davant desastres (DRP) provat.",
    parts: [
      {
        points: [
          "Espai: terra tècnic o distribució aèria, bastidors (racks) de 19 polzades mesurats en unitats U (1U = 1,75 polzades) i passadissos freds i calents.",
          "Cablejat estructurat i ordenat, separant la potència i les dades, amb safates i etiquetatge.",
          "Energia: dues escomeses, SAI o UPS (que cobreixen el temps fins que arrenca el grup electrogen), grup electrogen amb combustible, quadres de distribució i PDU als bastidors.",
          "Refrigeració: climatització de precisió (CRAC o CRAH), confinament de passadissos, free cooling i refrigeració líquida per a càrregues d'alta densitat.",
          "PUE (efectivitat en l'ús de l'energia) = energia total del CPD / energia dels equips TI. L'ideal és acostar-se a 1.",
        ],
      },
      {
        points: [
          "Redundància: N (sense redundància), N+1 (un component de reserva), 2N (tot duplicat) i 2N+1.",
          "Classificació Tier de l'Uptime Institute: Tier I bàsic (99,671 %), Tier II amb components redundants (99,741 %), Tier III mantenible concurrentment, amb diverses rutes (99,982 %), i Tier IV tolerant a fallades (99,995 %).",
          "Normes: TIA-942 (nivells de classificació 1 a 4) i EN 50600.",
          "Monitoratge ambiental (DCIM): temperatura, humitat, consum, fuites d'aigua, fum i accessos, amb alertes.",
        ],
      },
      {
        points: [
          "Hipervisor de tipus 1 (sobre el maquinari: VMware ESXi, Hyper-V, KVM, Xen) i de tipus 2 (sobre un sistema operatiu: VirtualBox, VMware Workstation).",
          "Virtualització completa, paravirtualització i assistida per maquinari (Intel VT-x, AMD-V).",
          "Avantatges: consolidació (menys servidors físics, menys consum i espai), aprovisionament ràpid, instantànies i migració en calent (vMotion, Live Migration).",
          "Riscos: concentració (si cau l'amfitrió, cauen moltes màquines), sobrecomprometre recursos i proliferació descontrolada de màquines virtuals (VM sprawl).",
        ],
      },
      {
        points: [
          "Disponibilitat = MTBF / (MTBF + MTTR). El 99,9 % equival a unes 8,76 hores d'aturada a l'any; el 99,99 %, a uns 52,6 minuts.",
          "Clústers actiu-passiu (un node espera per substituir l'altre) i actiu-actiu (tots treballen i es reparteixen la càrrega).",
          "Quòrum: mecanisme de majoria (nodes o disc testimoni) per evitar que dos nodes es creguin els actius alhora després d'una partició (split brain). Aïllament forçat (fencing o STONITH).",
          "Replicació de dades síncrona o asíncrona entre CPD.",
          "Balanceig de càrrega: algorismes de torn rotatiu (round robin), menys connexions o pes; comprovacions de salut; capa 4 (transport) o capa 7 (aplicació); balanceig global (GSLB) entre centres.",
        ],
      },
      {
        points: [
          "BIA (anàlisi d'impacte en el negoci): identificar els processos crítics, les dependències i l'impacte de la interrupció al llarg del temps, i fixar l'MTPD (temps màxim tolerable d'interrupció), el RTO i el RPO.",
          "Llocs alternatius: lloc calent (hot site, preparat i sincronitzat), tebi (warm site, parcialment preparat) i fred (cold site, només l'espai). També el núvol com a recuperació (DRaaS).",
          "DRP (pla de recuperació davant desastres): la part tecnològica del pla de continuïtat de negoci (BCP). Rols, procediments, ordre de recuperació i comunicació.",
          "Norma ISO 22301 (sistemes de gestió de la continuïtat del negoci). A l'ENS, mesures de continuïtat del servei [op.cont].",
        ],
        refs: [{ law: "ens", articles: ["26"] }],
      },
      {
        points: [
          "Proves de continuïtat: revisió documental, exercicis de taula, simulacions, proves en paral·lel i commutació real (de més senzilla a més completa).",
          "Calendari de proves, informe de resultats i actualització del pla segons les lliçons apreses.",
          "Vulnerabilitats del CPD: punts únics de fallada, dependència d'un sol proveïdor elèctric o de comunicacions i riscos naturals de la ubicació.",
          "Protecció física: ubicació discreta, control d'accés en diverses capes, videovigilància, detecció i extinció d'incendis amb gas, i protecció davant inundacions.",
        ],
      },
    ],
  },
  "b4-t7": {
    idea: "El medi físic determina l'abast, l'ample de banda i la qualitat d'una xarxa: mitjans guiats (parell trenat, coaxial, fibra) i no guiats (ràdio, microones, satèl·lit, òptic), pertorbacions del senyal, connectors i codificació, i el cablejat estructurat amb els seus subsistemes, categories i certificació.",
    parts: [
      {
        points: [
          "Parell trenat: UTP (sense apantallar), FTP o F/UTP (pantalla global), S/FTP (pantalla per a cada parell i global). Màxim de 100 metres per enllaç Ethernet.",
          "Categories: Cat 5e (1 Gbps), Cat 6 (1 Gbps, i 10 Gbps fins a uns 55 metres), Cat 6A (10 Gbps a 100 metres, 500 MHz), Cat 7 i 7A (apantallat, 600 i 1000 MHz) i Cat 8 (25 i 40 Gbps a 30 metres, per a CPD).",
          "Coaxial: conductor central i malla. Avui es fa servir en televisió i xarxes de cable (HFC, DOCSIS).",
          "Fibra multimode (nucli de 50 o 62,5 µm, LED o VCSEL, distàncies curtes; tipus OM1 a OM5) i monomode (nucli de 9 µm, làser, llargues distàncies; tipus OS1 i OS2). Immune a les interferències electromagnètiques.",
        ],
      },
      {
        points: [
          "Ràdio: ones omnidireccionals que travessen obstacles (Wi-Fi, mòbils, radiodifusió).",
          "Microones terrestres: enllaços punt a punt amb antenes direccionals que necessiten visió directa.",
          "Satèl·lit: òrbita geostacionària (GEO, uns 36.000 km, amb una latència alta d'uns 250 ms per trajecte) i òrbita baixa (LEO, constel·lacions com Starlink, amb latència baixa).",
          "Infraroig: abast curt i visió directa (comandaments). Òptica sense fil (FSO): làser per l'aire, entre edificis. Li-Fi: llum visible.",
        ],
      },
      {
        points: [
          "Atenuació: pèrdua de potència amb la distància, mesurada en dB. Es compensa amb repetidors o amplificadors.",
          "Soroll: tèrmic, impulsiu i diafonia (crosstalk: NEXT a l'extrem proper i FEXT a l'extrem llunyà). Relació senyal-soroll (SNR).",
          "Interferències electromagnètiques (EMI) i de radiofreqüència.",
          "Latència: retard de propagació, de transmissió i de processament.",
          "Ample de banda: rang de freqüències (Hz) o capacitat (bps). Teorema de Shannon: capacitat màxima C = B · log2(1 + S/N). Nyquist: 2B · log2(M) per a un canal sense soroll.",
        ],
      },
      {
        points: [
          "Connectors de coure: RJ45 (8P8C), amb els esquemes de connexió T568A i T568B.",
          "Connectors de fibra: LC (petit i habitual en equips), SC, ST i MPO o MTP (multifibra, per a 40 i 100 Gbps). Poliment PC, UPC o APC (verd, en angle).",
          "Transceptors: SFP (1 Gbps), SFP+ (10 Gbps), SFP28 (25 Gbps), QSFP+ i QSFP28 (40 i 100 Gbps).",
          "Codificació de línia: NRZ, Manchester (Ethernet de 10 Mbps), 4B/5B, 8B/10B i 64B/66B, i modulacions multinivell (PAM4, PAM5) per a velocitats altes.",
        ],
      },
      {
        points: [
          "Subsistemes (ISO/IEC 11801, EN 50173, TIA-568): campus o entre edificis, vertical o troncal (backbone, entre plantes), horitzontal (de l'armari de planta a la presa d'usuari) i àrea de treball.",
          "Sales: sala d'equips i armaris de telecomunicacions de planta, amb panells de connexió (patch panels) i latiguillos.",
          "Topologia en estrella jeràrquica. Enllaç permanent de 90 metres com a màxim més 10 metres de latiguillos (canal de 100 metres).",
          "Certificació: proves amb un certificador (mapa de fils, longitud, atenuació o pèrdua d'inserció, NEXT, pèrdua de retorn) per garantir la categoria. Documentació i etiquetatge (TIA-606).",
        ],
      },
    ],
  },
  "b4-t8": {
    idea: "Les xarxes locals Ethernet: topologies i estàndards IEEE 802, adreçament i dominis de col·lisió i de difusió, commutació amb VLAN, redundància sense bucles (STP, agregació) i seguretat d'accés (seguretat de port, 802.1X).",
    parts: [
      {
        points: [
          "Topologies físiques: bus, anell, estrella (la dominant), arbre i malla.",
          "Família IEEE 802: 802.1 (ponts, VLAN, STP, seguretat), 802.3 (Ethernet), 802.11 (Wi-Fi), 802.15 (xarxes personals: Bluetooth, Zigbee) i 802.16 (WiMAX).",
          "Velocitats Ethernet: 10BASE-T, 100BASE-TX, 1000BASE-T, 10GBASE-T, i en fibra 10GBASE-SR o LR, 25, 40, 100 i 400G.",
          "Alimentació per Ethernet (PoE): 802.3af (15,4 W), 802.3at o PoE+ (30 W) i 802.3bt (60 i 90 W).",
        ],
      },
      {
        points: [
          "Adreça MAC de 48 bits: OUI del fabricant (24 bits) més identificador del dispositiu. Unicast, multicast i broadcast (FF:FF:FF:FF:FF:FF).",
          "ARP: tradueix adreces IP a MAC mitjançant una difusió. Memòria cau ARP. Riscos: enverinament ARP.",
          "Trama Ethernet II: preàmbul, MAC de destinació i d'origen, tipus (EtherType), dades (46 a 1500 bytes) i FCS (CRC). L'etiqueta 802.1Q hi afegeix 4 bytes.",
          "Domini de col·lisió: el segment on dues trames poden col·lidir. Cada port d'un commutador és un domini propi i, en full dúplex, no n'hi ha.",
          "Domini de difusió: fins on arriba un broadcast. El limiten els encaminadors i les VLAN, no els commutadors.",
        ],
      },
      {
        points: [
          "Commutador (switch): aprèn les MAC d'origen en una taula (CAM) i reenvia cada trama només pel port de destinació. Si no la coneix, la inunda per tots els ports.",
          "Modes de commutació: emmagatzemar i reenviar (store-and-forward), cut-through i fragment-free.",
          "VLAN (802.1Q): divideixen un commutador en diverses xarxes lògiques, cadascuna amb el seu domini de difusió. Ports d'accés (una VLAN) i ports troncals (diverses VLAN etiquetades, amb una VLAN nativa sense etiqueta).",
          "Encaminament entre VLAN: un encaminador amb subinterfícies (router on a stick) o un commutador de capa 3 amb interfícies virtuals (SVI).",
        ],
      },
      {
        points: [
          "Els enllaços redundants en capa 2 creen bucles i tempestes de difusió, perquè les trames Ethernet no tenen TTL.",
          "STP (802.1D): elegeix un pont arrel (el que té l'identificador més baix) i bloqueja els enllaços sobrants. Estats dels ports: bloqueig, escolta, aprenentatge i reenviament. La convergència és lenta, de 30 a 50 segons.",
          "RSTP (802.1w): convergència ràpida, d'uns pocs segons, amb rols de port arrel, designat, alternatiu i de reserva. MSTP (802.1s): una instància per grup de VLAN.",
          "Agregació d'enllaços (802.3ad o 802.1AX, LACP): diversos enllaços físics es comporten com un de lògic, amb més amplada de banda i redundància.",
          "Apilament de commutadors i MLAG per tenir redundància sense dependre de l'STP.",
        ],
      },
      {
        points: [
          "Control d'accés al medi: CSMA/CD en Ethernet semidúplex (avui obsolet amb el full dúplex) i CSMA/CA en Wi-Fi.",
          "Dispositius per capa: repetidor i concentrador (capa 1, un sol domini de col·lisió), pont i commutador (capa 2), encaminador i commutador de capa 3 (capa 3), i passarel·la (fins a la capa 7).",
          "Disseny jeràrquic en tres capes: accés, distribució i nucli (core), o col·lapsat en dues. Als CPD, topologia spine-leaf.",
        ],
      },
      {
        points: [
          "Seguretat de port: limitar el nombre de MAC per port, fixar-les i bloquejar el port si se superen.",
          "802.1X: control d'accés per port. El suplicant (equip) s'autentica davant l'autenticador (commutador), que consulta el servidor d'autenticació (RADIUS) amb EAP. Pot assignar una VLAN dinàmicament.",
          "Altres proteccions: DHCP snooping (bloqueja servidors DHCP falsos), inspecció dinàmica d'ARP, protecció d'origen IP, protecció de l'arrel i de les BPDU a l'STP, i desactivar els ports que no es fan servir.",
          "Normativa aplicable: mesures de protecció de les comunicacions de l'ENS ([mp.com]), cablejat d'acord amb les normes ISO/IEC 11801 i guies CCN-STIC.",
        ],
      },
    ],
  },
  "b4-t9": {
    idea: "Operar una LAN dia a dia: inventari i IPAM, control d'accés (AAA, NAC, directoris), serveis bàsics (DHCP, DNS), mesura del trànsit i alertes i, sobretot, SNMP amb els seus components, operacions i versions.",
    parts: [
      {
        points: [
          "Inventari dels equips de xarxa (models, versions de firmware, ubicació, contractes) i topologia documentada, idealment generada automàticament (LLDP, CDP).",
          "IPAM (gestió d'adreces IP): plans d'adreçament, subxarxes, assignacions i integració amb DHCP i DNS. Evita conflictes i adreces perdudes.",
          "Gestió de la configuració: còpies automàtiques de la configuració dels equips, control de versions i comparació de canvis (Oxidized, RANCID).",
          "Plantilles i automatització de xarxa (NETCONF i YANG, Ansible) per aplicar configuracions coherents.",
        ],
      },
      {
        points: [
          "AAA: autenticació, autorització i registre de l'activitat (accounting). Protocols: RADIUS (UDP, xifra només la contrasenya, sovint per a l'accés a la xarxa) i TACACS+ (TCP, xifra tot el paquet i separa les tres funcions, per a l'administració d'equips).",
          "NAC (control d'accés a la xarxa): abans de deixar entrar un equip, comprova la identitat i l'estat (antivirus, pegats) i l'assigna a la VLAN o la política que correspon. Les zones de quarantena són per als equips que no compleixen.",
          "Directoris: LDAP o Active Directory, com a font d'identitats per a l'AAA.",
          "Polítiques d'accés per perfil (empleat, convidat, IoT) i segmentació.",
        ],
      },
      {
        points: [
          "DHCP: assignació dinàmica d'adreça IP, màscara, passarel·la i DNS. Procés DORA: descobriment, oferta, sol·licitud i confirmació (ports UDP 67 i 68). Àmbits, reserves, temps de concessió i agent de retransmissió (relay) entre subxarxes.",
          "DNS: resolució de noms jeràrquica (arrel, dominis de primer nivell, autoritatius), recursiva i iterativa. Registres A, AAAA, CNAME, MX, NS, PTR (inversa), SOA, TXT i SRV. Port 53 (UDP i TCP).",
          "Seguretat del DNS: DNSSEC (signatura de les respostes) i DNS sobre TLS o HTTPS. Separar els servidors interns dels externs.",
          "Altres serveis: NTP (hora, imprescindible per correlacionar registres i per a Kerberos) i syslog.",
        ],
      },
      {
        points: [
          "Captura de paquets: Wireshark o tcpdump, amb ports mirall (SPAN) o derivacions (TAP).",
          "Fluxos: NetFlow, IPFIX i sFlow resumeixen qui parla amb qui, quant i per quins ports, sense capturar el contingut.",
          "Comptadors d'interfície: bytes, paquets, errors i descarts, llegits per SNMP.",
          "Indicadors: latència, variació de la latència (jitter), pèrdua de paquets i ús dels enllaços. Llindars i alertes, amb línies base per detectar anomalies.",
        ],
      },
      {
        points: [
          "Components: el gestor (NMS, que consulta i rep notificacions) i l'agent (a cada equip gestionat).",
          "MIB: base d'informació de gestió, una estructura en arbre de variables. Cada variable té un OID (identificador d'objecte), com 1.3.6.1.2.1.1.5 per al nom del sistema. MIB-II és l'estàndard i els fabricants hi afegeixen les seves.",
          "Operacions: Get, GetNext, GetBulk (des de la versió 2c), Set (modificar), Response, Trap (notificació no confirmada de l'agent) i Inform (notificació confirmada, des de la versió 2c).",
          "Ports: UDP 161 per a les consultes a l'agent i UDP 162 per a les notificacions (traps) al gestor.",
          "Sondeig (polling): el gestor pregunta periòdicament. Traps: l'agent avisa quan passa alguna cosa. Es combinen.",
        ],
      },
      {
        points: [
          "SNMPv1: seguretat basada en cadenes de comunitat en text clar (public i private per defecte).",
          "SNMPv2c: hi afegeix GetBulk, Inform i comptadors de 64 bits, però manté les comunitats en text clar.",
          "SNMPv3: model de seguretat basat en usuaris (USM), amb autenticació (HMAC amb SHA) i xifratge (AES), i control d'accés per vistes (VACM).",
          "Nivells de SNMPv3: noAuthNoPriv, authNoPriv i authPriv. Bones pràctiques: només SNMPv3 amb authPriv, llistes de control d'accés a qui pot consultar i canviar les comunitats per defecte.",
        ],
      },
    ],
  },
  "b4-t10": {
    idea: "Com connectar seus llunyanes: commutació de circuits o de paquets i contractes amb operadors, fibra amb multiplexació per longitud d'ona (WDM), MPLS per a xarxes privades virtuals d'operador, SD-WAN com a evolució, protocols d'encaminament (BGP, OSPF) i paràmetres de qualitat.",
    parts: [
      {
        points: [
          "Commutació de circuits: camí dedicat durant tota la comunicació, amb capacitat garantida però poc eficient (xarxa telefònica tradicional, línies dedicades).",
          "Commutació de paquets: les dades es divideixen en paquets que comparteixen els enllaços. És més eficient, però la qualitat és variable (IP, i històricament X.25 i Frame Relay).",
          "Serveis d'operador: línies dedicades, Ethernet de l'operador (Metro Ethernet), MPLS, accés a Internet dedicat i fibra fins a la llar (FTTH, GPON).",
          "SLA amb l'operador: disponibilitat, latència, pèrdua, temps de resolució i penalitzacions. Contractació, a l'Administració, sovint per acords marc centralitzats.",
        ],
      },
      {
        points: [
          "Fibra òptica per al transport troncal a llarga distància, amb amplificadors òptics (EDFA).",
          "WDM (multiplexació per divisió en longitud d'ona): diverses longituds d'ona (colors) per la mateixa fibra, cadascuna amb un canal independent.",
          "CWDM (gruixuda): pocs canals molt separats (fins a 18, cada 20 nm), barata i per a distàncies curtes. DWDM (densa): molts canals molt junts (de 40 a més de 96, cada 0,8 nm o menys), per a llargues distàncies i molta capacitat.",
          "ROADM: multiplexors reconfigurables que afegeixen o extreuen longituds d'ona sense convertir el senyal a elèctric.",
        ],
      },
      {
        points: [
          "MPLS (commutació d'etiquetes multiprotocol): els paquets s'encaminen per una etiqueta curta en lloc de consultar l'adreça IP a cada salt. Es considera una capa 2,5.",
          "Elements: LER (encaminador de vora, que posa o treu les etiquetes) i LSR (encaminador intern, que les intercanvia). LSP: el camí etiquetat. FEC: grup de paquets que es tracten igual.",
          "Distribució d'etiquetes: LDP o RSVP-TE (amb enginyeria de trànsit). Etiquetes de 20 bits dins d'una capçalera de 32 bits.",
          "Serveis: VPN de capa 3 (L3VPN, amb BGP i dominis VRF per client) i VPN de capa 2 (VPLS, pseudocables). Enginyeria de trànsit i qualitat de servei amb les classes del camp EXP o TC.",
        ],
      },
      {
        points: [
          "SD-WAN: xarxa d'àrea àmplia definida per programari. Una capa superposada (overlay) de túnels xifrats sobre diversos accessos (MPLS, Internet, 4G o 5G).",
          "Control centralitzat: un orquestrador i un controlador defineixen les polítiques, i els equips de les seus (edge) les apliquen. Aprovisionament automàtic (zero-touch).",
          "Selecció dinàmica del camí segons l'aplicació i la qualitat mesurada de cada enllaç (latència, pèrdua, jitter).",
          "Seguretat: xifratge IPsec, segmentació i integració amb serveis de seguretat al núvol (SASE, SSE).",
          "Avantatges: menys cost que l'MPLS pur, més agilitat i visibilitat de les aplicacions.",
        ],
      },
      {
        points: [
          "OSPF: protocol interior d'estat d'enllaç. Cada encaminador coneix tota la topologia de la seva àrea i calcula el camí més curt amb Dijkstra. Àrees, amb l'àrea 0 com a troncal. Convergència ràpida. Mètrica: cost, segons l'amplada de banda.",
          "IS-IS: també d'estat d'enllaç, molt usat pels operadors.",
          "BGP: protocol exterior de vector de camí entre sistemes autònoms, que és el que fa funcionar Internet. Port TCP 179. eBGP entre sistemes autònoms i iBGP dins d'un. La selecció de ruta es basa en atributs (AS_PATH, LOCAL_PREF, MED) i en polítiques.",
          "Altres: RIP (vector distància, obsolet) i EIGRP (Cisco). Redistribució de rutes entre protocols.",
        ],
      },
      {
        points: [
          "Redundància: dos operadors, dues rutes físiques diferents, dos encaminadors i protocols de passarel·la redundant (VRRP, HSRP).",
          "Monitoratge: sondes actives (IP SLA, TWAMP) i passives, i mesura contínua de l'SLA.",
          "Latència: retard d'extrem a extrem. Jitter: variació de la latència, crític per a veu i vídeo. Pèrdua: percentatge de paquets perduts.",
          "Valors orientatius per a veu: latència d'un sol sentit per sota de 150 ms (recomanació G.114 de la UIT-T), jitter per sota de 30 ms i pèrdua per sota de l'1 %.",
        ],
      },
    ],
  },
  "b4-t11": {
    idea: "Xarxes sense fils Wi-Fi: estàndards 802.11 i bandes, tècniques de modulació (OFDM, MIMO), arquitectura (punts d'accés, controladors, itinerància), planificació de cobertura i capacitat, seguretat (WPA2, WPA3, 802.1X) i altres tecnologies sense fil (Bluetooth, NFC) amb la normativa radioelèctrica.",
    parts: [
      {
        points: [
          "Estàndards: 802.11b (2,4 GHz, 11 Mbps), 802.11a (5 GHz, 54 Mbps), 802.11g (2,4 GHz, 54 Mbps), 802.11n o Wi-Fi 4 (2,4 i 5 GHz, MIMO, fins a 600 Mbps), 802.11ac o Wi-Fi 5 (5 GHz, fins a diversos Gbps), 802.11ax o Wi-Fi 6 i 6E (2,4, 5 i 6 GHz, OFDMA) i 802.11be o Wi-Fi 7 (canals de 320 MHz, operació en diversos enllaços o MLO).",
          "Banda de 2,4 GHz: més abast, però molt congestionada. Només hi ha tres canals que no se solapen (1, 6 i 11).",
          "Banda de 5 GHz: més canals i menys interferències, però menys abast. Alguns canals requereixen selecció dinàmica de freqüència (DFS) per no interferir amb radars.",
          "Banda de 6 GHz (Wi-Fi 6E i 7): molt d'espectre net. Amplades de canal de 20, 40, 80, 160 i 320 MHz.",
        ],
      },
      {
        points: [
          "OFDM: divideix el canal en moltes subportadores ortogonals, i és resistent a les reflexions (multicamí). OFDMA (Wi-Fi 6): assigna grups de subportadores a usuaris diferents a la vegada.",
          "MIMO: diverses antenes per enviar i rebre diversos fluxos espacials alhora. MU-MIMO: diversos usuaris simultanis. Conformació del feix (beamforming): dirigir el senyal cap al client.",
          "Modulació: BPSK, QPSK i QAM (64, 256, 1024 i 4096-QAM a Wi-Fi 7). Com més densa, més velocitat, però més sensible al soroll.",
          "Tècniques d'espectre eixamplat dels primers estàndards: seqüència directa (DSSS) i salt de freqüència (FHSS).",
        ],
      },
      {
        points: [
          "Punts d'accés autònoms (configurats un per un) o lleugers, gestionats per un controlador (WLC) local o al núvol.",
          "Funcions del controlador: configuració centralitzada, gestió dels recursos de ràdio (canal i potència automàtics), itinerància i polítiques de seguretat.",
          "Itinerància (roaming): el client passa d'un punt d'accés a un altre mantenint la sessió. Estàndards 802.11r (transició ràpida), 802.11k (llista de veïns) i 802.11v (gestió de la xarxa).",
          "Modes d'operació: infraestructura (BSS i ESS amb un SSID), ad hoc (IBSS), malla (mesh) i pont entre edificis. Un punt d'accés pot servir diversos SSID, associats a VLAN diferents.",
        ],
      },
      {
        points: [
          "Estudi de cobertura: predictiu (amb plànols i models de propagació) i in situ (mesures reals). Mapes de calor de senyal.",
          "Indicadors: RSSI (potència rebuda, per exemple −67 dBm per a veu), SNR i interferència.",
          "Capacitat: nombre de clients i tipus de trànsit per punt d'accés, densitat en sales i auditoris, i amplada de canal adequada (més estreta en zones denses).",
          "Planificació de canals i potència per minimitzar la interferència entre punts d'accés del mateix canal. Obstacles: parets, metall, vidre i aigua.",
        ],
      },
      {
        points: [
          "WEP i WPA (TKIP) estan trencats i no s'han de fer servir.",
          "WPA2: xifratge AES-CCMP. En mode personal (PSK, contrasenya compartida) o empresarial (802.1X amb EAP i RADIUS, credencials individuals).",
          "WPA3: el mode personal fa servir SAE (encaixada de mans resistent als atacs de diccionari fora de línia) i el mode empresarial té una opció de 192 bits. Protecció de les trames de gestió (PMF, 802.11w) obligatòria.",
          "Mètodes EAP: EAP-TLS (certificats a les dues bandes, el més segur), PEAP i EAP-TTLS (certificat al servidor i contrasenya a dins d'un túnel).",
          "Xarxes de convidats: aïllades de la xarxa interna, amb portal captiu, límits de temps i d'amplada de banda, i Enhanced Open (OWE) per xifrar les xarxes obertes. Sistemes de detecció d'intrusions sense fil (WIPS) per detectar punts d'accés falsos.",
        ],
      },
      {
        points: [
          "Bluetooth (IEEE 802.15.1 en origen, ara Bluetooth SIG): 2,4 GHz amb salt de freqüència, curt abast. Bluetooth de baix consum (BLE) per a sensors i balises.",
          "NFC: comunicació de camp proper (13,56 MHz, uns pocs centímetres), per a pagaments, control d'accés i lectura del DNIe. RFID: identificació per radiofreqüència.",
          "Altres: Zigbee i Thread (802.15.4, domòtica i IoT), LoRaWAN i NB-IoT (llarg abast i baix consum).",
          "Normativa: les bandes d'ús comú (ISM) no necessiten llicència, però tenen límits de potència. A Espanya, el Quadre Nacional d'Atribució de Freqüències (CNAF) i la Llei 11/2022 general de telecomunicacions. Límits d'exposició (RD 1066/2001). Marcatge CE dels equips de ràdio (Directiva 2014/53/UE).",
        ],
      },
    ],
  },
  "b4-t12": {
    idea: "Defensa en profunditat a la xarxa: segmentació i confiança zero, dispositius de protecció (tallafocs, proxy, WAF, IDS/IPS), criptografia (simètrica, asimètrica, hash), PKI i signatura, protocols segurs (TLS, SSH, IPsec) i VPN amb la protecció dels llocs de treball.",
    parts: [
      {
        points: [
          "Segmentació: dividir la xarxa en zones segons la funció i el nivell de confiança (usuaris, servidors, gestió, convidats, IoT), amb controls entre elles.",
          "DMZ (zona desmilitaritzada): xarxa intermèdia on es posen els serveis exposats a Internet, separada de la xarxa interna. Disseny amb un o dos tallafocs.",
          "Microsegmentació: polítiques fines entre càrregues de treball (fins i tot dins del mateix segment), habitual en CPD virtualitzats i al núvol.",
          "Confiança zero (zero trust, NIST SP 800-207): no confiar mai per la ubicació a la xarxa; verificar sempre la identitat i l'estat del dispositiu, amb mínim privilegi i inspecció contínua. Accés de xarxa de confiança zero (ZTNA) per substituir la VPN tradicional.",
        ],
      },
      {
        points: [
          "Tallafocs: de filtratge de paquets (sense estat), d'inspecció amb estat (stateful) i de nova generació (NGFW, que identifica aplicacions i usuaris i hi integra IPS).",
          "Proxy: intermediari que filtra i registra la navegació (proxy directe). El proxy invers protegeix i publica els servidors.",
          "WAF (tallafocs d'aplicacions web): filtra atacs de capa 7 (injecció SQL, XSS) segons regles com les del conjunt OWASP CRS.",
          "IDS (detecta i alerta) davant IPS (detecta i bloqueja en línia). Per signatures o per anomalies. De xarxa (NIDS) o d'equip (HIDS). Exemples: Snort i Suricata.",
          "Altres: EDR als llocs de treball, filtratge de correu (antiespam, sandbox), filtratge DNS i URL, i protecció contra la denegació de servei distribuïda (anti-DDoS).",
        ],
      },
      {
        points: [
          "Simètrica: la mateixa clau per xifrar i desxifrar. És ràpida. Algorismes: AES (128, 192 o 256 bits) i ChaCha20. Obsolets: DES i 3DES. Modes d'operació: CBC, CTR i GCM (que també autentica).",
          "Asimètrica: un parell de claus, pública i privada. El que xifra la pública només ho desxifra la privada (confidencialitat), i el que signa la privada es verifica amb la pública (autenticitat). Algorismes: RSA (2048 bits o més), corbes el·líptiques (ECDSA, Ed25519) i intercanvi de claus Diffie-Hellman o ECDH. Postquàntics: ML-KEM i ML-DSA (NIST, 2024).",
          "Hash: resum de mida fixa, unidireccional i resistent a col·lisions (SHA-256, SHA-3). Obsolets: MD5 i SHA-1. Per a contrasenyes cal un hash lent i amb sal (bcrypt, scrypt, Argon2).",
          "MAC i HMAC: hash amb clau secreta, que garanteix integritat i autenticitat, però no el no-repudi, perquè la clau és compartida.",
          "Gestió de claus: generació, distribució, emmagatzematge (mòduls de seguretat de maquinari, HSM), rotació, revocació i destrucció. Les claus i els algorismes s'han d'escollir d'acord amb la guia CCN-STIC 807.",
        ],
      },
      {
        points: [
          "PKI (infraestructura de clau pública): autoritat de certificació (CA, arrel i subordinades), autoritat de registre (RA, que verifica la identitat), repositori i serveis de validació.",
          "Certificat X.509: lliga una clau pública a una identitat i està signat per la CA. Conté el subjecte, l'emissor, el període de validesa, la clau pública i les extensions d'ús.",
          "Revocació: llistes de certificats revocats (CRL) o consulta en línia (OCSP).",
          "Signatura digital: es calcula el hash del document i es xifra amb la clau privada del signant. El receptor el desxifra amb la clau pública i el compara. Garanteix autenticitat, integritat i no-repudi.",
          "Segell de temps: una autoritat de segellat de temps (TSA, com TS@) signa el hash del document amb la data i l'hora, i demostra que el document existia en aquell moment (RFC 3161).",
        ],
      },
      {
        points: [
          "TLS 1.3: encaixada de mans en una sola anada i tornada, només amb xifratges segurs i secret perfecte cap endavant (PFS) obligatori. TLS 1.2 encara és acceptable; SSL i TLS 1.0 i 1.1 són obsolets.",
          "SSH: accés remot segur (port 22), autenticació amb claus, túnels i transferència de fitxers (SFTP, SCP).",
          "IPsec: seguretat a la capa de xarxa. AH (autenticació i integritat, sense xifratge) i ESP (xifratge i autenticació). Mode transport (protegeix la càrrega) i mode túnel (protegeix tot el paquet original, per a VPN entre seus). Negociació de claus amb IKEv2.",
          "Altres protocols segurs: HTTPS, SFTP o FTPS, LDAPS, SNMPv3, DNSSEC i S/MIME (correu signat i xifrat).",
        ],
      },
      {
        points: [
          "VPN d'accés remot: connecta un usuari a la xarxa corporativa, amb IPsec o amb VPN SSL o TLS (amb client o des del navegador).",
          "VPN entre seus (site-to-site): connecta xarxes senceres de manera permanent, normalment amb IPsec en mode túnel.",
          "Túnel complet (tot el trànsit va per la VPN) o túnel dividit (split tunneling, només el trànsit corporatiu). El túnel dividit és més eficient, però el lloc de treball queda exposat.",
          "Seguretat del lloc de treball (endpoint): xifratge del disc, EDR, pegats, tallafocs local, autenticació multifactor i comprovació de l'estat abans de connectar. Teletreball segur: guies del CCN i perfil de compliment de l'ENS.",
        ],
      },
    ],
  },
  "b4-t13": {
    idea: "Com funciona Internet per dins (sistemes autònoms, operadors, interconnexió), els seus serveis bàsics (DNS, web, correu, hora), HTTP i la distribució de continguts, la transició d'IPv4 a IPv6 i la Internet de les coses, amb els seus protocols i reptes de seguretat.",
    parts: [
      {
        points: [
          "Internet és una xarxa de xarxes: sistemes autònoms (AS, xarxes amb una política d'encaminament pròpia i un número ASN) interconnectats amb BGP.",
          "Trànsit (transit): un operador paga a un altre perquè li porti el trànsit cap a la resta d'Internet. Intercanvi (peering): dos operadors intercanvien el seu trànsit sense pagar, normalment.",
          "Operadors de nivell 1 (tier 1, que arriben a tot Internet només amb peering), nivell 2 i nivell 3 (accés).",
          "Punts neutres d'intercanvi (IXP): infraestructures on molts operadors s'interconnecten. A Espanya, ESPANIX i CATNIX, entre altres.",
          "Governança: ICANN i IANA (noms, números i paràmetres), registres regionals (RIPE NCC per a Europa) i IETF (estàndards, en documents RFC). El domini .es el gestiona Red.es.",
        ],
      },
      {
        points: [
          "DNS: sistema de noms jeràrquic i distribuït (vegeu el tema 9).",
          "Web: HTTP sobre TCP o QUIC, servidors web (Apache, Nginx, IIS).",
          "Correu: SMTP (enviament entre servidors, ports 25 i 587 amb autenticació), POP3 (110 o 995) i IMAP (143 o 993) per llegir. Antifrau i antispam: SPF, DKIM i DMARC.",
          "Transferència de fitxers: FTP (ports 20 i 21, insegur), SFTP i FTPS.",
          "Hora: NTP (port UDP 123), amb una jerarquia d'estrats. A Espanya, l'hora oficial la dona el Reial Institut i Observatori de l'Armada.",
          "Altres: missatgeria, veu sobre IP, accés remot i serveis al núvol.",
        ],
      },
      {
        points: [
          "HTTP: protocol de petició i resposta sense estat. Mètodes GET, POST, PUT, PATCH i DELETE. Capçaleres, codis d'estat i galetes.",
          "HTTPS: HTTP sobre TLS (port 443). HTTP/2 multiplexa diverses peticions en una connexió; HTTP/3 funciona sobre QUIC (UDP) i redueix la latència.",
          "URL: esquema://usuari@amfitrió:port/camí?consulta#fragment. URI és el concepte general i URN un nom persistent.",
          "CDN (xarxa de distribució de continguts): servidors distribuïts que guarden còpies dels continguts a prop de l'usuari. Redueix la latència, descarrega l'origen i ajuda contra la denegació de servei.",
          "Resolució de noms: el client pregunta al resolutor recursiu, que pregunta als servidors arrel, de domini de primer nivell i autoritatius, i desa la resposta durant el temps que indica el TTL.",
        ],
      },
      {
        points: [
          "Esgotament d'IPv4: l'IANA va repartir els darrers blocs el 2011 i el RIPE NCC es va quedar sense adreces el 2019.",
          "Mesures pal·liatives: CIDR, adreces privades i NAT, incloent-hi el NAT d'operador (CGNAT).",
          "IPv6: 128 bits, espai pràcticament il·limitat, capçalera simplificada, autoconfiguració (SLAAC), sense broadcast i amb seguretat (IPsec) integrable.",
          "Transició: doble pila (IPv4 i IPv6 alhora, l'opció preferida), túnels (6in4, 6rd) i traducció (NAT64 amb DNS64, 464XLAT).",
          "Futur: IPv6 per defecte, xarxes definides per programari, encaminament segur (RPKI) i protocols més eficients.",
        ],
      },
      {
        points: [
          "IoT: objectes físics amb sensors (mesuren) i actuadors (actuen) connectats a la xarxa.",
          "Arquitectura: dispositius, passarel·les (gateways, que tradueixen protocols i agreguen dades), xarxa, plataforma al núvol i aplicacions.",
          "Computació a la vora (edge) i fog: processar les dades a prop d'on es generen per reduir la latència, l'amplada de banda i la dependència de la connexió.",
          "Aplicacions: ciutats intel·ligents, indústria 4.0, salut, energia i agricultura.",
        ],
      },
      {
        points: [
          "MQTT: protocol lleuger de publicació i subscripció sobre TCP, amb un intermediari (broker) i temes. Té tres nivells de qualitat de servei (0, 1 i 2). Port 1883, o 8883 amb TLS.",
          "CoAP: protocol web lleuger sobre UDP, semblant a REST, per a dispositius amb pocs recursos.",
          "Gestió: aprovisionament, inventari, monitoratge i actualitzacions per l'aire (OTA), signades i verificades.",
          "Identitat dels dispositius: certificats o elements segurs, i no fer servir mai contrasenyes per defecte compartides.",
          "Seguretat: dispositius sovint limitats i poc actualitzats. Cal segmentar-los en xarxes separades, xifrar les comunicacions i aplicar les obligacions del Reglament europeu de ciberresiliència (2024). Guia ETSI EN 303 645.",
        ],
      },
    ],
  },
  "b4-t14": {
    idea: "La convergència de veu, vídeo i dades sobre IP: xarxes de nova generació (NGN) amb capes separades, l'arquitectura IMS, la veu sobre IP i els seus protocols (SIP, SDP, RTP), la qualitat de servei mesurada (MOS) i les comunicacions unificades.",
    parts: [
      {
        points: [
          "NGN (xarxa de nova generació, UIT-T): una sola xarxa de paquets basada en IP per a tots els serveis, en lloc d'una xarxa per servei.",
          "Separació en capes: transport (accés i nucli IP), control (sessió i senyalització) i serveis (aplicacions), amb interfícies obertes.",
          "Independència entre serveis i transport: es poden crear serveis nous sense canviar la xarxa.",
          "Interconnexió amb les xarxes tradicionals (telefonia commutada i xarxa digital de serveis integrats, XDSI) mitjançant passarel·les.",
        ],
      },
      {
        points: [
          "IMS (subsistema multimèdia IP): arquitectura del 3GPP per oferir serveis multimèdia sobre IP en xarxes fixes i mòbils. És la base de la veu sobre LTE i 5G (VoLTE, VoNR).",
          "Funcions de control de sessió (CSCF): P-CSCF (primer punt de contacte del terminal), I-CSCF (punt d'entrada a la xarxa de l'operador) i S-CSCF (gestió de la sessió i aplicació dels serveis).",
          "HSS: base de dades dels abonats amb els perfils i les credencials.",
          "Servidors d'aplicacions (AS), funcions de recursos multimèdia (MRF) i passarel·les cap a altres xarxes (MGCF, MGW, BGCF).",
          "La senyalització es fa amb SIP.",
        ],
      },
      {
        points: [
          "VoIP: transmissió de la veu en paquets IP. ToIP (telefonia sobre IP): el servei de telefonia complet (centraletes, numeració, serveis).",
          "Digitalització: mostreig, quantificació i codificació amb un còdec.",
          "Còdecs: G.711 (64 kbps, sense compressió, qualitat de referència), G.729 (8 kbps), G.722 (banda ampla, 64 kbps) i Opus (adaptatiu, de 6 a 510 kbps, a WebRTC).",
          "Components: terminals (telèfons IP, programari), centraleta IP (IP-PBX, com Asterisk), passarel·les, controladors de vora de sessió (SBC) i troncals SIP amb l'operador.",
        ],
      },
      {
        points: [
          "SIP (RFC 3261): protocol de senyalització basat en text per establir, modificar i finalitzar sessions. Ports 5060 (UDP o TCP) i 5061 (amb TLS).",
          "Mètodes SIP: INVITE (iniciar), ACK, BYE (finalitzar), CANCEL, REGISTER (registrar la ubicació), OPTIONS, i també SUBSCRIBE, NOTIFY i MESSAGE. Respostes com a HTTP: 1xx provisional (180 sonant), 2xx èxit (200 OK), 4xx error del client (404, 486 ocupat) i 5xx o 6xx.",
          "Elements SIP: agents d'usuari (UA), servidor proxy, servidor de registre (registrar) i servidor de redirecció.",
          "SDP: descriu la sessió multimèdia (còdecs, adreces i ports) dins dels missatges SIP, amb un model d'oferta i resposta.",
          "RTP: transporta l'àudio i el vídeo en temps real sobre UDP, amb números de seqüència i marques de temps. RTCP: estadístiques de qualitat (pèrdua, jitter). SRTP: versió xifrada. Interconnexió amb la telefonia tradicional amb passarel·les i protocols com H.248 o MGCP.",
        ],
      },
      {
        points: [
          "La veu és molt sensible al retard, a la variació del retard i a les pèrdues, però tolera alguna pèrdua sense retransmissions.",
          "Objectius: latència d'un sol sentit per sota de 150 ms (UIT-T G.114), jitter per sota de 30 ms i pèrdua per sota de l'1 %.",
          "Mecanismes: marcatge DSCP EF per a la veu, cues de prioritat, VLAN de veu, memòria intermèdia contra el jitter i ocultació de pèrdues.",
          "MOS (puntuació mitjana d'opinió): qualitat percebuda d'1 (dolenta) a 5 (excel·lent). Un MOS a partir de 4 es considera de qualitat telefònica. Model E (UIT-T G.107), amb el factor R, per estimar-lo a partir dels paràmetres de xarxa.",
        ],
      },
      {
        points: [
          "Comunicacions unificades (UC): integren veu, vídeo, missatgeria instantània, presència, correu, conferències i col·laboració en una mateixa experiència.",
          "Presència: saber si una persona està disponible, ocupada o absent, per triar el millor canal.",
          "Missatgeria instantània i xat d'equip, amb historial i compartició de fitxers.",
          "Videotrucades i reunions, amb compartició de pantalla. Integració amb aplicacions de negoci (CRM, calendari).",
          "Desplegament local o al núvol (UCaaS). A l'Administració, solucions corporatives que han de complir l'ENS.",
        ],
      },
    ],
  },
  "b4-t15": {
    idea: "L'evolució de les xarxes mòbils de 2G a 5G, la seva arquitectura (accés ràdio, nucli, mobilitat, SIM), l'espectre i la qualitat, i la gestió segura del parc de dispositius mòbils (MDM, EMM, UEM), amb els models d'ús personal (BYOD) i la confiança zero.",
    parts: [
      {
        points: [
          "2G (GSM): digital, veu i SMS, amb commutació de circuits. GPRS (2,5G) i EDGE (2,75G) hi afegeixen dades per paquets.",
          "3G (UMTS, amb la interfície ràdio WCDMA): dades de banda ampla mòbil. HSPA i HSPA+ n'augmenten la velocitat.",
          "4G (LTE i LTE-Advanced): totalment IP, amb modulació OFDMA. La veu va per VoLTE sobre IMS. Nucli EPC.",
          "5G (3GPP, des de la versió 15): tres escenaris. eMBB (banda ampla mòbil millorada, alta velocitat), URLLC (comunicacions ultrafiables i de baixa latència, al voltant d'1 ms) i mMTC (comunicacions massives entre màquines, IoT). Desplegament no autònom (NSA, sobre un nucli 4G) o autònom (SA, amb el nucli 5GC).",
        ],
      },
      {
        points: [
          "Xarxa d'accés ràdio (RAN): estacions base (BTS a 2G, NodeB a 3G, eNodeB a 4G, gNodeB a 5G).",
          "Nucli de xarxa: a 4G, l'EPC (MME per a la mobilitat, S-GW i P-GW per al trànsit, HSS per als abonats). A 5G, el 5GC amb arquitectura basada en serveis (AMF, SMF, UPF, UDM, AUSF, entre altres), virtualitzable i amb segmentació de la xarxa (network slicing).",
          "Mobilitat: traspàs entre cel·les (handover) i actualització de la ubicació.",
          "Itinerància (roaming): ús de la xarxa d'un altre operador, nacional o internacional. A la UE, «roaming com a casa».",
          "SIM: identifica l'abonat (IMSI) i en guarda les claus d'autenticació. eSIM: SIM integrada i reprogramable a distància. iSIM: integrada al processador. A 5G, l'identificador permanent (SUPI) s'envia xifrat (SUCI) per protegir la privacitat.",
        ],
      },
      {
        points: [
          "Bandes: baixes (700 i 800 MHz) per a cobertura i interior d'edificis; mitjanes (1,8 i 2,1 GHz, i 3,5 GHz, la banda pionera de la 5G) per a l'equilibri entre cobertura i capacitat; i mil·limètriques (26 GHz) per a molta capacitat en poc abast.",
          "Cobertura: macrocel·les i cel·les petites (petites, pico i femto) per densificar la xarxa en zones d'alta demanda.",
          "Capacitat: depèn de l'espectre disponible, l'eficiència espectral (MIMO massiu, modulació) i la densitat de cel·les.",
          "Qualitat: velocitat, latència, cobertura i disponibilitat. Les llicències d'espectre les assigna el Ministeri per subhasta, amb obligacions de cobertura.",
        ],
      },
      {
        points: [
          "MDM (gestió de dispositius mòbils): inventari, configuració (perfils de Wi-Fi, VPN i correu), polítiques (codi de desbloqueig, xifratge), bloqueig i esborrament remot.",
          "MAM (gestió d'aplicacions mòbils): distribució, configuració i protecció de les aplicacions corporatives i de les seves dades.",
          "EMM (gestió de la mobilitat empresarial): MDM, MAM i gestió de continguts i identitats.",
          "UEM (gestió unificada dels dispositius finals): gestiona en una sola consola mòbils, tauletes, portàtils i ordinadors de sobretaula (Intune, Workspace ONE, MaaS360).",
          "Compliment: comprovar que el dispositiu compleix les polítiques (sistema operatiu actualitzat, sense jailbreak o root) abans de donar-li accés.",
        ],
      },
      {
        points: [
          "BYOD (porta el teu propi dispositiu): l'empleat fa servir el seu dispositiu personal per treballar. Altres models: COPE (corporatiu amb ús personal permès) i COBO (només corporatiu).",
          "Contenidorització: separar les dades i aplicacions corporatives de les personals (perfil de treball d'Android Enterprise, inscripció d'usuari d'Apple), de manera que l'empresa només gestiona la part corporativa.",
          "Xifratge del dispositiu i de les dades corporatives, i esborrament selectiu (només la part corporativa) o complet.",
          "Confiança zero: accés condicionat a la identitat, l'estat del dispositiu i el context, amb autenticació multifactor.",
          "Al sector públic: guia CCN-STIC 827 i perfils de seguretat per a mòbils, respectant la privacitat de l'empleat (LOPDGDD, art. 87).",
        ],
      },
    ],
  },
  "b4-t16": {
    idea: "Com es dimensiona i s'opera un servei de videoconferència: captura i codificació de l'àudio i el vídeo, protocols (SIP, H.323, WebRTC), còdecs i adaptació de la qualitat, arquitectures (MCU, SFU, punt a punt, núvol), requisits de xarxa i l'equipament i la seguretat de les sales.",
    parts: [
      {
        points: [
          "Captura: càmeres (resolució, òptica, enquadrament automàtic) i micròfons (de taula, de sostre o en matriu), amb processament del senyal.",
          "Processament de l'àudio: cancel·lació de l'eco acústic (AEC), supressió del soroll i control automàtic del guany (AGC).",
          "Codificació: comprimir l'àudio i el vídeo amb còdecs per transmetre'ls per la xarxa.",
          "Sincronització labial (lip sync): mantenir alineats l'àudio i el vídeo amb les marques de temps de l'RTP i l'RTCP.",
        ],
      },
      {
        points: [
          "H.323 (UIT-T): família de protocols més antiga, binària, amb porters (gatekeepers), passarel·les i MCU. Inclou H.225 i H.245.",
          "SIP (IETF): senyalització basada en text, més flexible. És l'estàndard actual a la videoconferència de sala i a les comunicacions unificades.",
          "WebRTC: videoconferència directament des del navegador, sense connectors. Fa servir ICE, STUN i TURN per travessar el NAT, DTLS-SRTP per xifrar i còdecs com VP8, VP9, H.264, AV1 i Opus.",
          "Mitjans: RTP i RTCP sobre UDP, i SRTP quan van xifrats. BFCP o H.239 per compartir contingut, com una presentació.",
        ],
      },
      {
        points: [
          "Còdecs de vídeo: H.264 o AVC (el més compatible), H.265 o HEVC (la meitat de taxa de bits per a la mateixa qualitat), VP8 i VP9 (oberts, de Google) i AV1 (obert i molt eficient).",
          "Resolucions: 720p (HD), 1080p (Full HD) i 4K. Fotogrames per segon: 30 o 60.",
          "Taxa de bits orientativa: de 1 a 2 Mbps per a 720p i de 2 a 4 Mbps per a 1080p amb H.264, segons el moviment de la imatge.",
          "Adaptació: la taxa de bits s'ajusta segons l'estat de la xarxa. Simulcast (s'envien diverses qualitats alhora) i codificació escalable (SVC, en capes), perquè cada receptor rebi la qualitat que pot suportar.",
          "Còdecs d'àudio: G.711, G.722 (banda ampla) i Opus.",
        ],
      },
      {
        points: [
          "Punt a punt: dos participants connectats directament. Simple i amb la latència més baixa.",
          "MCU (unitat de control multipunt): rep tots els fluxos, els descodifica, els barreja en una sola imatge composta i la torna a codificar per a cadascú. Consumeix molta CPU, però el client és lleuger i té una interoperabilitat àmplia.",
          "SFU (unitat de reenviament selectiu): reenvia els fluxos sense descodificar-los ni barrejar-los. Escala millor i té menys latència, però el client ha de rebre i descodificar diversos fluxos. És l'arquitectura habitual de WebRTC i de les plataformes al núvol.",
          "Serveis al núvol (Teams, Webex, Zoom, entre altres) davant infraestructura pròpia. Interoperabilitat amb les sales SIP mitjançant passarel·les. A l'Administració, cal que la solució triada compleixi l'ENS i sigui interoperable amb les sales existents.",
        ],
      },
      {
        points: [
          "Dimensionar l'amplada de banda: per participant i per sala, de pujada i de baixada, amb un marge per als pics i la sobrecàrrega dels protocols.",
          "QoS: marcatge DSCP (AF41 per al vídeo interactiu i EF per a l'àudio) i prioritat a la xarxa interna i a la WAN.",
          "Requisits orientatius: latència d'un sol sentit per sota de 150 ms, jitter per sota de 30 ms i pèrdua per sota de l'1 % (el vídeo és més sensible a la pèrdua que la veu).",
          "Mecanismes de protecció: correcció d'errors cap endavant (FEC), retransmissions selectives i memòries intermèdies contra el jitter.",
        ],
      },
      {
        points: [
          "Acústica de la sala: limitar la reverberació amb materials absorbents, aïllar-la del soroll exterior i col·locar bé els micròfons.",
          "Il·luminació: llum difusa i uniforme a la cara, sense contrallums (finestres al darrere dels participants). Temperatura de color coherent.",
          "Càmeres a l'altura dels ulls, amb enquadrament automàtic o seguiment de qui parla. Pantalles de mida adequada a la sala (una per als participants remots i una altra per al contingut).",
          "Micròfons i altaveus amb cancel·lació de l'eco. Controls senzills, amb una tauleta o un botó d'un sol toc per entrar a la reunió.",
          "Seguretat: xifratge dels mitjans (SRTP, DTLS) i de la senyalització (TLS), xifratge d'extrem a extrem si cal, sales d'espera i contrasenyes, control de qui pot gravar i compliment de l'ENS i de la protecció de dades en les gravacions.",
        ],
      },
    ],
  },
};
