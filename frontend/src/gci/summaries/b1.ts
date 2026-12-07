import type { TopicSummary } from "./types";

// Bloc 1 · Organització de l'Estat i administració electrònica.
// Resums d'estudi propis: els articles citats es poden obrir a la norma des de la pàgina del tema.
export const B1: Record<string, TopicSummary> = {
  "b1-t1": {
    idea: "La Constitució de 1978 defineix Espanya com un Estat social i democràtic de dret amb forma de monarquia parlamentària. A l'examen cauen sobretot l'estructura (títols i articles frontera), la classificació dels drets amb les seves garanties (art. 53) i les funcions i el referendament del Rei.",
    parts: [
      {
        points: [
          "Estructura: preàmbul, títol preliminar i deu títols (I a X), 169 articles, 4 disposicions addicionals, 9 transitòries, 1 derogatòria i 1 final.",
          "Art. 1: Estat social i democràtic de dret; valors superiors: llibertat, justícia, igualtat i pluralisme polític. La sobirania nacional resideix en el poble espanyol; forma política: monarquia parlamentària.",
          "Art. 2: unitat de la Nació i dret a l'autonomia de nacionalitats i regions. Art. 3: castellà oficial de l'Estat i altres llengües cooficials segons els Estatuts.",
          "Art. 9.3 garanteix: legalitat, jerarquia normativa, publicitat de les normes, irretroactivitat de les disposicions sancionadores no favorables o restrictives de drets, seguretat jurídica, responsabilitat i interdicció de l'arbitrarietat dels poders públics.",
          "Mapa de títols: I drets i deures (10-55), II Corona (56-65), III Corts (66-96), IV Govern i Administració (97-107), V Govern-Corts (108-116), VI Poder judicial (117-127), VII Economia i Hisenda (128-136), VIII Organització territorial (137-158), IX Tribunal Constitucional (159-165), X Reforma (166-169).",
          "Reforma ordinària (art. 167): 3/5 de cada cambra; referèndum si ho demana 1/10 d'una cambra en 15 dies. Reforma agreujada (art. 168) per a revisió total o per tocar el títol preliminar, la secció 1a del capítol II del títol I o el títol II: 2/3, dissolució, ratificació per les noves cambres per 2/3 i referèndum obligatori.",
          "Reformes fetes: 1992 (art. 13.2, sufragi passiu de ciutadans UE en eleccions municipals), 2011 (art. 135, estabilitat pressupostària) i 2024 (art. 49, persones amb discapacitat).",
        ],
        refs: [{ law: "constitucio", articles: ["1", "2", "9", "167", "168"] }],
      },
      {
        points: [
          "Títol I: art. 10 (dignitat i interpretació dels drets segons la Declaració Universal i els tractats); capítol I, espanyols i estrangers (11-13); capítol II, drets i llibertats (14-38); capítol III, principis rectors (39-52); capítol IV, garanties (53-54); capítol V, suspensió (55).",
          "Art. 14 (igualtat) queda fora de les seccions però té la mateixa protecció que la secció 1a.",
          "Secció 1a, drets fonamentals i llibertats públiques (15-29): vida (15), llibertat ideològica i religiosa (16), llibertat i seguretat amb detenció preventiva de màxim 72 hores (17), honor, intimitat, domicili, secret de les comunicacions i límit a l'ús de la informàtica (18), residència i circulació (19), expressió i informació (20), reunió (21), associació (22), participació (23), tutela judicial efectiva (24), legalitat penal (25), educació (27), sindicació i vaga (28), petició (29).",
          "Secció 2a, drets i deures dels ciutadans (30-38): defensa d'Espanya i objecció de consciència (30), contribuir a les despeses públiques (31), matrimoni (32), propietat i herència (33), fundació (34), deure i dret de treballar (35), col·legis professionals (36), negociació col·lectiva (37), llibertat d'empresa (38).",
          "Principis rectors (39-52): família, protecció social, salut (43), cultura, medi ambient (45), habitatge (47), joventut, discapacitat (49), gent gran i consumidors.",
          "Majoria d'edat als 18 anys (art. 12). L'art. 13 regula els drets dels estrangers i l'extradició.",
        ],
        refs: [{ law: "constitucio", articles: ["10", "14", "17", "18", "20", "24", "28"] }],
      },
      {
        points: [
          "Art. 53.1: els drets del capítol II vinculen tots els poders públics; només una llei que en respecti el contingut essencial en pot regular l'exercici; tutela pel recurs d'inconstitucionalitat.",
          "Art. 53.2: l'art. 14 i la secció 1a (i l'objecció de consciència de l'art. 30) tenen procediment preferent i sumari davant els tribunals ordinaris i recurs d'empara davant el Tribunal Constitucional.",
          "Art. 53.3: els principis rectors informen la legislació i l'actuació dels poders públics, però només es poden al·legar davant els tribunals d'acord amb les lleis que els despleguin.",
          "Art. 81: el desenvolupament dels drets fonamentals es fa per llei orgànica, que requereix majoria absoluta del Congrés en una votació final sobre el conjunt.",
          "Art. 54: el Defensor del Poble, alt comissionat de les Corts, defensa els drets del títol I i supervisa l'Administració.",
          "Art. 55.1: en l'estat d'excepció o de setge (mai en l'alarma) es poden suspendre els arts. 17, 18.2, 18.3, 19, 20.1.a i d, 20.5, 21, 28.2 i 37.2. L'art. 17.3 (drets del detingut) no es pot suspendre en l'estat d'excepció.",
          "Art. 55.2: suspensió individual dels arts. 17.2, 18.2 i 18.3 per a investigacions de bandes armades o terrorisme, amb intervenció judicial i control parlamentari.",
          "Art. 116: alarma, declarada pel Govern per un màxim de 15 dies (la pròrroga requereix autorització del Congrés); excepció, pel Govern amb autorització prèvia del Congrés, màxim 30 dies prorrogables 30 més; setge, per majoria absoluta del Congrés a proposta exclusiva del Govern.",
        ],
        refs: [{ law: "constitucio", articles: ["53", "54", "55", "81", "116"] }],
      },
      {
        points: [
          "Art. 56: el Rei és el Cap de l'Estat, símbol de la seva unitat i permanència; arbitra i modera el funcionament regular de les institucions; té la més alta representació en les relacions internacionals. La seva persona és inviolable i no està subjecta a responsabilitat.",
          "Referendament (arts. 56.3 i 64): els actes del Rei els refrenda el President del Govern i, si escau, els ministres competents. La proposta i el nomenament del President del Govern i la dissolució de l'art. 99.5 els refrenda el President del Congrés. Dels actes en responen les persones que els refrenden.",
          "Successió (art. 57): ordre regular de primogenitura i representació; preferència de la línia anterior, del grau més pròxim, de l'home sobre la dona en el mateix grau i de més edat sobre menys. Les abdicacions i renúncies es resolen per llei orgànica.",
          "Regència (art. 59) per minoria d'edat o inhabilitació reconeguda per les Corts; tutela del Rei menor (art. 60). Jurament davant les Corts en ser proclamat (art. 61).",
          "Funcions (art. 62): sancionar i promulgar les lleis; convocar i dissoldre les Corts i convocar eleccions; convocar referèndum; proposar el candidat a President, nomenar-lo i posar fi a les seves funcions; nomenar i separar els membres del Govern a proposta del President; expedir els decrets acordats pel Consell de Ministres; comandament suprem de les Forces Armades; exercir el dret de gràcia (sense indults generals); presidir el Consell de Ministres quan ho estimi oportú, a petició del President; Alt Patronatge de les Reials Acadèmies.",
          "Art. 63: acredita els ambaixadors; manifesta el consentiment de l'Estat en els tractats; declara la guerra i fa la pau amb autorització prèvia de les Corts. Art. 65: rep una quantitat global dels pressupostos i nomena lliurement els membres de la seva Casa.",
        ],
        refs: [{ law: "constitucio", articles: ["56", "57", "62", "63", "64", "65"] }],
      },
    ],
  },
  "b1-t2": {
    idea: "Les Corts Generals (Congrés i Senat) representen el poble, legislen, aproven els pressupostos i controlen el Govern. El Tribunal Constitucional és l'intèrpret suprem de la Constitució i el Defensor del Poble és l'alt comissionat de les Corts per protegir els drets.",
    parts: [
      {
        points: [
          "Bicameralisme imperfecte: el Congrés té la primacia (investidura, confiança, censura, aixecar el vet del Senat).",
          "Congrés (art. 68): entre 300 i 400 diputats (la LOREG en fixa 350), circumscripció provincial, Ceuta i Melilla amb un diputat cadascuna, sistema proporcional, mandat de 4 anys.",
          "Senat (art. 69): cambra de representació territorial. Quatre senadors per província; a les illes, tres a cada illa major (Gran Canària, Mallorca, Tenerife) i un a cada una de la resta; dos a Ceuta i dos a Melilla; a més, cada comunitat autònoma en designa un i un altre per cada milió d'habitants.",
          "Estatut dels parlamentaris (art. 71): inviolabilitat per les opinions, immunitat (no poden ser inculpats ni processats sense autorització de la cambra) i aforament davant la Sala Penal del Tribunal Suprem. Vot personal i indelegable (art. 79.3).",
          "Funcionament: cada cambra aprova el seu reglament per majoria absoluta (art. 72); dos períodes ordinaris de sessions, setembre-desembre i febrer-juny (art. 73); Diputació Permanent amb un mínim de 21 membres (art. 78); acords per majoria dels presents si hi ha la majoria dels membres (art. 79).",
        ],
        refs: [{ law: "constitucio", articles: ["66", "68", "69", "71", "73", "78", "79"] }],
      },
      {
        points: [
          "Iniciativa legislativa (art. 87): Govern, Congrés, Senat, assemblees de les comunitats autònomes i iniciativa popular amb 500.000 signatures (exclosa en matèries orgàniques, tributàries, internacionals i de gràcia).",
          "Tramitació (art. 90): el Senat té dos mesos per vetar (majoria absoluta) o esmenar; el Congrés aixeca el vet per majoria absoluta, o per majoria simple passats dos mesos. En projectes urgents el termini del Senat és de 20 dies naturals. El Rei sanciona en 15 dies (art. 91).",
          "Tipus de normes amb rang de llei: lleis orgàniques (art. 81), lleis ordinàries, decrets legislatius per delegació de les Corts (textos articulats amb llei de bases o textos refosos amb llei ordinària, arts. 82-85) i decrets llei (art. 86).",
          "Decret llei (art. 86): només en cas d'extraordinària i urgent necessitat; no pot afectar les institucions bàsiques de l'Estat, els drets del títol I, el règim de les comunitats autònomes ni el dret electoral general; el Congrés l'ha de convalidar o derogar en 30 dies.",
          "Control del Govern: preguntes i interpel·lacions (art. 111), compareixences, comissions d'investigació (art. 76), qüestió de confiança i moció de censura (arts. 112-114).",
          "Pressupostos (art. 134): els elabora el Govern i els aproven les Corts; s'han de presentar al Congrés almenys tres mesos abans que acabin els de l'any anterior; si no s'aproven abans del primer dia de l'exercici, es prorroguen automàticament. La llei de pressupostos no pot crear tributs.",
        ],
        refs: [{ law: "constitucio", articles: ["81", "82", "86", "87", "90", "134"] }],
      },
      {
        points: [
          "Composició (art. 159): 12 magistrats nomenats pel Rei; 4 a proposta del Congrés per 3/5, 4 del Senat per 3/5 (entre candidats de les assemblees autonòmiques, per la LOTC), 2 del Govern i 2 del Consell General del Poder Judicial.",
          "Requisits: juristes de reconeguda competència amb més de 15 anys d'exercici professional. Mandat de 9 anys, renovació per terceres parts cada 3 anys. El President l'elegeix el Ple entre els seus membres per 3 anys.",
          "Competències (art. 161): recurs d'inconstitucionalitat contra lleis i normes amb rang de llei, recurs d'empara, conflictes de competència entre l'Estat i les comunitats autònomes o entre elles, i impugnació per part del Govern de disposicions autonòmiques (que n'implica la suspensió, que el TC ha de ratificar o aixecar en un màxim de 5 mesos).",
          "També: qüestió d'inconstitucionalitat que planteja un jutge (art. 163), control previ de tractats internacionals (art. 95) i conflictes en defensa de l'autonomia local (LOTC).",
          "Legitimació per al recurs d'inconstitucionalitat (art. 162): President del Govern, Defensor del Poble, 50 diputats, 50 senadors i òrgans executius i assemblees de les comunitats autònomes. Termini general de 3 mesos des de la publicació de la norma.",
          "Recurs d'empara: qualsevol persona física o jurídica amb interès legítim, el Defensor del Poble i el Ministeri Fiscal. Les sentències es publiquen al BOE, tenen valor de cosa jutjada i no admeten cap recurs (art. 164).",
        ],
        refs: [{ law: "constitucio", articles: ["159", "161", "162", "163", "164"] }, { law: "tribunal-constitucional", articles: ["2", "31", "32", "33"] }],
      },
      {
        points: [
          "Regulació: art. 54 de la Constitució i Llei orgànica 3/1981. Alt comissionat de les Corts Generals per defensar els drets del títol I; pot supervisar l'activitat de l'Administració.",
          "Elecció: per les Corts, amb 3/5 del Congrés i després 3/5 del Senat; si no s'aconsegueix, 3/5 del Congrés i majoria absoluta del Senat. Mandat de 5 anys. Pot ser elegit qualsevol espanyol major d'edat amb ple ús dels drets civils i polítics.",
          "Independència: no està subjecte a mandat imperatiu, no rep instruccions de cap autoritat i gaudeix d'inviolabilitat. L'assisteixen dos adjunts (primer i segon).",
          "Queixes: les pot presentar qualsevol persona física o jurídica que invoqui un interès legítim, sense restriccions per nacionalitat, residència, sexe, minoria d'edat, incapacitat legal o internament. Són gratuïtes, signades i dins d'un any des que es coneixen els fets.",
          "Actuacions: investiga, formula advertiments, recomanacions, recordatoris de deures i suggeriments; no pot anul·lar actes. Presenta un informe anual a les Corts. Pot interposar recursos d'inconstitucionalitat i d'empara. És el Mecanisme Nacional de Prevenció de la Tortura.",
        ],
        refs: [{ law: "constitucio", articles: ["54"] }, { law: "defensor-poble", articles: ["1", "2", "10", "15"] }],
      },
    ],
  },
  "b1-t3": {
    idea: "El Govern dirigeix la política interior i exterior, l'Administració i la defensa, i exerceix la funció executiva i la potestat reglamentària. Neix de la confiança del Congrés (investidura) i en respon políticament (qüestió de confiança i moció de censura). Es regula als títols IV i V de la Constitució i a la Llei 50/1997.",
    parts: [
      {
        points: [
          "Composició (art. 98 CE): President, vicepresidents si n'hi ha, ministres i els altres membres que estableixi la llei.",
          "El President dirigeix l'acció del Govern i coordina les funcions dels altres membres, sense perjudici de la responsabilitat directa de cada ministre en la seva gestió.",
          "Incompatibilitats: els membres del Govern no poden exercir funcions representatives diferents del mandat parlamentari, cap altra funció pública ni activitat professional o mercantil.",
          "Llei 50/1997: requisits (nacionalitat espanyola, majoria d'edat, drets de sufragi actiu i passiu, no estar inhabilitat), Consell de Ministres, comissions delegades del Govern i òrgans de col·laboració i suport (secretaris d'Estat, Comissió General de Secretaris d'Estat i Sotssecretaris, Secretariat del Govern, gabinets).",
        ],
        refs: [{ law: "constitucio", articles: ["98"] }, { law: "govern", articles: ["1", "11", "12"] }],
      },
      {
        points: [
          "Investidura (art. 99): després de cada renovació del Congrés, el Rei consulta els representants dels grups i, a través del President del Congrés, proposa un candidat. El candidat exposa el seu programa i demana la confiança.",
          "Cal majoria absoluta en la primera votació; si no, 48 hores després n'hi ha prou amb la majoria simple. Si cap candidat no obté la confiança en dos mesos des de la primera votació, el Rei dissol les dues cambres i convoca eleccions, amb el referendament del President del Congrés.",
          "Cessament (art. 101): després d'eleccions generals, per pèrdua de la confiança parlamentària, per dimissió o mort del President. El Govern cessant continua en funcions fins que pren possessió el nou.",
          "Govern en funcions (Llei 50/1997, art. 21): es limita al despatx ordinari dels assumptes públics. No pot aprovar el projecte de pressupostos ni presentar projectes de llei; el President en funcions no pot proposar la dissolució ni plantejar la qüestió de confiança, i no se li pot presentar una moció de censura.",
          "Responsabilitat penal (art. 102): davant la Sala Penal del Tribunal Suprem. Per traïció o delictes contra la seguretat de l'Estat, l'acusació requereix la iniciativa d'1/4 del Congrés i l'aprovació per majoria absoluta; no hi cap la gràcia.",
        ],
        refs: [{ law: "constitucio", articles: ["99", "101", "102"] }, { law: "govern", articles: ["21"] }],
      },
      {
        points: [
          "Art. 97 CE: el Govern dirigeix la política interior i exterior, l'Administració civil i militar i la defensa de l'Estat; exerceix la funció executiva i la potestat reglamentària d'acord amb la Constitució i les lleis.",
          "Formes de les decisions (Llei 50/1997, art. 24): reials decrets del President del Govern, reials decrets acordats en Consell de Ministres, acords del Consell de Ministres, acords de comissions delegades i ordres ministerials.",
          "Jerarquia dels reglaments: reials decrets (del President i del Consell de Ministres), després ordres de comissions delegades i després ordres ministerials. Cap reglament no pot vulnerar la Constitució, les lleis ni un altre reglament de rang superior.",
          "El Govern també té iniciativa legislativa (projectes de llei), dicta decrets llei (art. 86) i decrets legislatius (art. 82) i proposa la dissolució de les Corts.",
          "Art. 103: l'Administració serveix amb objectivitat els interessos generals i actua segons els principis d'eficàcia, jerarquia, descentralització, desconcentració i coordinació, amb submissió plena a la llei i al dret. Art. 106: els tribunals controlen la potestat reglamentària i la legalitat de l'actuació administrativa.",
        ],
        refs: [{ law: "constitucio", articles: ["97", "103", "106"] }, { law: "govern", articles: ["24", "26"] }],
      },
      {
        points: [
          "Art. 108: el Govern respon solidàriament de la seva gestió política davant el Congrés.",
          "Qüestió de confiança (art. 112): la planteja el President, amb deliberació prèvia del Consell de Ministres, sobre el seu programa o una declaració de política general. S'entén atorgada amb la majoria simple.",
          "Moció de censura (art. 113): l'ha de proposar almenys 1/10 dels diputats i ha d'incloure un candidat a President (moció constructiva). No es pot votar fins passats cinc dies i en els dos primers es poden presentar mocions alternatives. Cal majoria absoluta. Si no prospera, els signants no en poden presentar cap altra en el mateix període de sessions.",
          "Efectes (art. 114): si el Congrés nega la confiança, el Govern dimiteix i es procedeix a una nova investidura; si s'aprova la moció de censura, el candidat s'entén investit i el Rei el nomena.",
          "Dissolució anticipada (art. 115): la proposa el President, amb deliberació del Consell de Ministres i sota la seva responsabilitat. No es pot fer mentre es tramita una moció de censura ni abans que passi un any des de l'anterior dissolució (llevat de l'art. 99.5).",
          "Instruments ordinaris de control (art. 111): preguntes i interpel·lacions; una interpel·lació pot acabar en una moció en què la cambra manifesta la seva posició.",
        ],
        refs: [{ law: "constitucio", articles: ["108", "111", "112", "113", "114", "115"] }],
      },
    ],
  },
  "b1-t4": {
    idea: "La Llei 19/2013 té tres pilars: publicitat activa (el que l'Administració ha de publicar sense que ningú ho demani), dret d'accés a la informació pública (el que qualsevol persona pot demanar) i bon govern (obligacions i sancions per als alts càrrecs). L'Agenda 2030 de l'ONU completa el tema amb els 17 Objectius de Desenvolupament Sostenible.",
    parts: [
      {
        points: [
          "Àmbit (art. 2): totes les administracions públiques i el seu sector públic; també la Casa del Rei, el Congrés, el Senat, el Tribunal Constitucional, el CGPJ, el Banc d'Espanya, el Consell d'Estat, el Defensor del Poble, el Tribunal de Comptes i el Consell Econòmic i Social, pel que fa a les seves activitats subjectes a dret administratiu.",
          "També (art. 3): partits polítics, sindicats, organitzacions empresarials i entitats privades que rebin més de 100.000 € d'ajudes públiques en un any, o que almenys el 40 % dels seus ingressos siguin ajudes públiques (amb un mínim de 5.000 €).",
          "Què s'ha de publicar: informació institucional, organitzativa i de planificació (art. 6); de rellevància jurídica, com projectes normatius i directrius (art. 7); econòmica, pressupostària i estadística, com contractes, convenis, subvencions, pressupostos, retribucions i declaracions de béns dels alts càrrecs (art. 8).",
          "Com (art. 5): a les seus electròniques o webs, de manera periòdica i actualitzada, clara, estructurada i entenedora, preferentment en formats reutilitzables i accessibles.",
          "Portal de la Transparència (art. 10): punt únic de l'Administració General de l'Estat que concentra la publicitat activa i les sol·licituds d'accés.",
        ],
        refs: [{ law: "transparencia", articles: ["2", "3", "5", "6", "7", "8", "10"] }],
      },
      {
        points: [
          "Titularitat (art. 12): totes les persones tenen dret a accedir a la informació pública (art. 105.b CE). Informació pública (art. 13): continguts o documents en poder dels subjectes obligats, elaborats o adquirits en l'exercici de les seves funcions.",
          "Sol·licitud (art. 17): per qualsevol mitjà que permeti deixar constància de la identitat, la informació demanada, una adreça de contacte i la modalitat preferida. No cal motivar-la.",
          "Límits (art. 14): seguretat nacional, defensa, relacions exteriors, seguretat pública, prevenció de delictes, funcions de vigilància i inspecció, interessos econòmics i comercials, secret professional i propietat intel·lectual, confidencialitat en la presa de decisions, medi ambient, entre altres. S'apliquen de forma justificada i proporcionada, ponderant l'interès públic, i es pot donar accés parcial (art. 16).",
          "Dades personals (art. 15): les dades especialment protegides requereixen consentiment exprés i per escrit; per a la resta, es pondera l'interès públic i els drets afectats.",
          "Inadmissió (art. 18): informació en curs d'elaboració o de publicació general; informació auxiliar o de suport (notes, esborranys, opinions, informes interns); informació que requereix una acció prèvia de reelaboració; sol·licituds a un òrgan que no té la informació si no se'n coneix el competent; sol·licituds manifestament repetitives o abusives.",
          "Terminis: tercers afectats, 15 dies per a al·legacions (art. 19). Resolució en un mes des que la rep l'òrgan competent, ampliable un mes més pel volum o la complexitat; el silenci és desestimatori (art. 20). L'accés és gratuït, tret de les còpies o els canvis de format (art. 22).",
          "Reclamació (art. 24): potestativa davant el Consell de Transparència i Bon Govern, en un mes, i prèvia al contenciós administratiu. El Consell resol en tres mesos, i si no resol, es desestima.",
        ],
        refs: [{ law: "transparencia", articles: ["12", "13", "14", "15", "17", "18", "20", "24"] }],
      },
      {
        points: [
          "Naturalesa (arts. 33-40): autoritat administrativa independent amb personalitat jurídica pròpia i plena capacitat d'obrar, que actua amb autonomia i independència.",
          "Finalitats: promoure la transparència, vetllar pel compliment de la publicitat activa, salvaguardar el dret d'accés i garantir les disposicions de bon govern.",
          "Òrgans: la Comissió de Transparència i Bon Govern i el President, que també presideix la Comissió.",
          "President: nomenat per reial decret per un mandat no renovable de 5 anys, entre persones de reconegut prestigi, després de comparèixer davant la comissió corresponent del Congrés, que n'ha de refrendar el nomenament per majoria absoluta.",
          "Resol les reclamacions de l'art. 24 contra resolucions estatals. Les comunitats autònomes poden tenir òrgan propi (a Catalunya, la GAIP) o conveniar-ho amb el Consell. Presenta una memòria anual a les Corts.",
        ],
        refs: [{ law: "transparencia", articles: ["33", "34", "36", "37", "38"] }],
      },
      {
        points: [
          "Àmbit (art. 25): membres del Govern, secretaris d'Estat i alts càrrecs de l'Administració General de l'Estat i del seu sector públic, i els càrrecs equivalents autonòmics i locals.",
          "Principis (art. 26): generals, com transparència en la gestió, dedicació al servei públic, imparcialitat, igualtat de tracte, diligència i bona fe; i d'actuació, com plena dedicació, reserva sobre la informació, no acceptar regals que superin els usos habituals i no valer-se de la posició per obtenir avantatges.",
          "Infraccions: en matèria de conflicte d'interessos (remet a la Llei 3/2015, reguladora de l'exercici de l'alt càrrec), de gestió economicopressupostària (art. 28, per exemple compromisos de despesa sense crèdit) i disciplinàries (art. 29).",
          "Sancions (art. 30): amonestació per les lleus; per les greus i molt greus, declaració de l'incompliment i publicació al BOE, pèrdua d'indemnitzacions per cessament i, per les molt greus, destitució i prohibició de ser nomenat alt càrrec entre 5 i 10 anys. A més, obligació de restituir i indemnitzar.",
        ],
        refs: [{ law: "transparencia", articles: ["25", "26", "27", "28", "29", "30"] }],
      },
      {
        points: [
          "Aprovada per l'Assemblea General de les Nacions Unides el 25 de setembre de 2015 (resolució 70/1, «Transformar el nostre món»). 17 objectius i 169 fites, amb un marc d'indicadors de seguiment.",
          "Esferes, les cinc P: persones, planeta, prosperitat, pau i aliances. Caràcter universal, integrat i indivisible; lema: «no deixar ningú enrere».",
          "Els 17 ODS: 1 fi de la pobresa; 2 fam zero; 3 salut i benestar; 4 educació de qualitat; 5 igualtat de gènere; 6 aigua neta i sanejament; 7 energia assequible i no contaminant; 8 treball digne i creixement econòmic; 9 indústria, innovació i infraestructura; 10 reducció de les desigualtats; 11 ciutats i comunitats sostenibles; 12 producció i consum responsables; 13 acció climàtica; 14 vida submarina; 15 vida d'ecosistemes terrestres; 16 pau, justícia i institucions sòlides; 17 aliances per assolir els objectius.",
          "Els més lligats a l'Administració i a les TIC: ODS 16 (institucions eficaces, responsables i transparents; accés públic a la informació) i ODS 9 (infraestructures i accés a les TIC).",
          "Seguiment: Fòrum Polític d'Alt Nivell de l'ONU i informes nacionals voluntaris. Espanya: Pla d'Acció per a la implementació (2018) i Estratègia de Desenvolupament Sostenible 2030 (2021).",
        ],
      },
    ],
  },
  "b1-t5": {
    idea: "Bloc de normes d'igualtat: dones i homes (LO 3/2007), violència de gènere (LO 1/2004), igualtat de tracte (Llei 15/2022), persones trans i LGTBI (Llei 4/2023), discapacitat (RDL 1/2013) i dependència (Llei 39/2006). A l'examen es pregunten conceptes, percentatges, graus i obligacions concretes de les administracions i les empreses.",
    parts: [
      {
        points: [
          "LO 3/2007: principi d'igualtat de tracte (art. 3); discriminació directa i indirecta (art. 6); assetjament sexual i per raó de sexe (art. 7); discriminació per embaràs o maternitat (art. 8); indemnitat davant represàlies (art. 9); accions positives (art. 11).",
          "Composició equilibrada: cap dels dos sexes no pot superar el 60 % ni quedar per sota del 40 % (disposició addicional primera). La LO 2/2024 de representació paritària l'estén a llistes electorals, Govern i òrgans de direcció.",
          "Informes d'impacte de gènere en els projectes normatius i plans (art. 19) i estadístiques desagregades per sexe (art. 20).",
          "Plans d'igualtat (art. 45): obligatoris per a les empreses de 50 o més persones treballadores (des de la reforma del 2019), amb diagnosi negociada i inscripció al registre.",
          "Administració General de l'Estat: pla per a la igualtat (art. 64), protocol contra l'assetjament sexual i per raó de sexe (art. 62), criteris d'igualtat en els processos selectius i unitats d'igualtat a cada ministeri (art. 77).",
        ],
        refs: [{ law: "igualtat", articles: ["3", "6", "7", "11", "45", "46", "64", "77"] }],
      },
      {
        points: [
          "Objecte (LO 1/2004, art. 1): la violència que, com a manifestació de la discriminació i de les relacions de poder dels homes sobre les dones, exerceixen sobre elles els qui són o han estat els seus cònjuges o hi han tingut una relació afectiva semblant, encara que no hi hagin conviscut.",
          "Comprèn tota violència física i psicològica, incloses les agressions a la llibertat sexual, les amenaces, les coaccions i la privació arbitrària de llibertat. La violència vicària s'hi va afegir el 2021.",
          "Mesures de sensibilització i prevenció en educació, publicitat, mitjans i àmbit sanitari.",
          "Drets de les dones: informació, assistència social integral, assistència jurídica gratuïta, drets laborals i de Seguretat Social i drets econòmics.",
          "Funcionàries víctimes: reducció o reordenació de jornada, mobilitat geogràfica i excedència per raó de violència de gènere (TREBEP art. 89.5), sense temps mínim de serveis i amb reserva del lloc els primers 6 mesos, prorrogables.",
          "Institucions: Delegació del Govern contra la Violència de Gènere, jutjats de violència sobre la dona, Fiscal contra la Violència sobre la Dona i ordre de protecció. Pacte d'Estat contra la violència de gènere (2017, renovat el 2025).",
        ],
        refs: [{ law: "violencia-genere", articles: ["1", "17", "18", "24", "26"] }],
      },
      {
        points: [
          "Llei 15/2022: protegeix contra la discriminació per naixement, origen racial o ètnic, sexe, religió, conviccions, edat, discapacitat, orientació o identitat sexual, expressió de gènere, malaltia o condició de salut, estat serològic, predisposició genètica, llengua, situació socioeconòmica o qualsevol altra condició.",
          "Tipus de discriminació (art. 6): directa, indirecta, per associació, per error, múltiple i interseccional; també l'assetjament discriminatori, la inducció a discriminar i les represàlies.",
          "Inversió de la càrrega de la prova quan hi ha indicis de discriminació. Autoritat Independent per a la Igualtat de Tracte i la No-discriminació.",
          "Llei 4/2023 (persones trans i LGTBI): rectificació registral de la menció del sexe per declaració de la persona, sense informes mèdics ni tractaments, des dels 16 anys. Entre 14 i 16 anys cal l'assistència dels representants legals, i entre 12 i 14 autorització judicial. Cal ratificar-la en un màxim de 3 mesos.",
          "Obligacions laborals de la Llei 4/2023: les empreses de més de 50 persones treballadores han de tenir mesures planificades per a la igualtat de les persones LGTBI i un protocol contra l'assetjament i la violència.",
        ],
        refs: [{ law: "igualtat-tracte", articles: ["2", "6", "30"] }, { law: "trans-lgtbi", articles: ["15", "43", "44"] }],
      },
      {
        points: [
          "Text refós (RDL 1/2013): són persones amb discapacitat les que tenen deficiències físiques, mentals, intel·lectuals o sensorials, previsiblement permanents, que en interactuar amb diverses barreres poden impedir-los la participació plena. Als efectes legals, la discapacitat reconeguda és d'un grau igual o superior al 33 % (art. 4).",
          "Principis: dignitat, vida independent, no-discriminació, accessibilitat universal, disseny universal o per a totes les persones, participació, diàleg civil i transversalitat de les polítiques.",
          "Ocupació: les empreses de 50 o més persones treballadores han de reservar almenys el 2 % de la plantilla (art. 42). A l'ocupació pública, el TREBEP (art. 59) reserva com a mínim el 7 % de les vacants, de les quals un 2 % per a persones amb discapacitat intel·lectual.",
          "Marc internacional: Convenció de l'ONU sobre els drets de les persones amb discapacitat (2006). El 2024 es va reformar l'art. 49 de la Constitució per parlar de «persones amb discapacitat».",
          "Accessibilitat digital: el RD 1112/2018 obliga les webs i aplicacions del sector públic a complir la norma UNE-EN 301 549 (equivalent a WCAG 2.1 AA), a publicar una declaració d'accessibilitat i a atendre queixes. Es tracta a fons al tema 14 del bloc 3.",
        ],
        refs: [{ law: "discapacitat", articles: ["1", "2", "4", "42"] }, { law: "accessibilitat", articles: ["5", "15"] }],
      },
      {
        points: [
          "Llei 39/2006: crea el Sistema per a l'Autonomia i Atenció a la Dependència (SAAD), amb la col·laboració de l'Estat, les comunitats autònomes i les entitats locals.",
          "Graus (art. 26): grau I, dependència moderada (ajuda almenys un cop al dia); grau II, dependència severa (ajuda dos o tres cops al dia, sense suport permanent); grau III, gran dependència (ajuda diverses vegades al dia i suport indispensable i continu).",
          "Nivells de protecció: mínim (garantit per l'Administració General de l'Estat), acordat (entre l'Estat i cada comunitat) i addicional (el que afegeixi cada comunitat).",
          "Prestacions de servei, que són prioritàries: prevenció, teleassistència, ajuda a domicili, centres de dia i de nit i atenció residencial. Prestacions econòmiques: vinculada al servei, per a cures a l'entorn familiar (excepcional) i d'assistència personal.",
          "La valoració la fan òrgans de les comunitats autònomes amb un barem estatal. Els beneficiaris participen en el cost segons la seva capacitat econòmica. Coordinació al Consell Territorial de Serveis Socials i del SAAD.",
        ],
        refs: [{ law: "dependencia", articles: ["1", "6", "14", "15", "26"] }],
      },
    ],
  },
  "b1-t6": {
    idea: "Tema de marc estratègic (agendes digitals) i de peces tècniques i jurídiques de la identitat digital: diferència entre identificar-se i signar, tipus de signatura de l'eIDAS i els seus efectes, serveis de confiança i com es valida un certificat.",
    parts: [
      {
        points: [
          "Societat de la informació: les dades i el coneixement són el recurs central, i les TIC transformen l'economia, l'Administració i la vida social. Riscos: bretxa digital (d'accés, d'ús i de competències) i dependència tecnològica.",
          "Marc legal bàsic: Llei 34/2002 de serveis de la societat de la informació i comerç electrònic (LSSI) i Llei 11/2022 general de telecomunicacions.",
          "Estratègia europea: Programa de política «Camí cap a la Dècada Digital» 2030 (Decisió (UE) 2022/2481), amb objectius per a 2030: 80 % d'adults amb competències digitals bàsiques, 20 milions d'especialistes TIC, connectivitat gigabit per a tothom, 75 % d'empreses amb núvol, big data o IA, 100 % dels serveis públics clau en línia, accés a la història clínica electrònica i identificació electrònica.",
          "Estratègia espanyola: Espanya Digital 2025 (2020), actualitzada com a Espanya Digital 2026; Pla de Digitalització de les Administracions Públiques 2021-2025 i fons europeus del Pla de Recuperació.",
        ],
        refs: [{ law: "decada-digital", articles: ["2", "4"] }],
      },
      {
        points: [
          "Aprovada pel Consell de Ministres el febrer de 2013 com a estratègia espanyola alineada amb l'Agenda Digital per a Europa (iniciativa de l'Estratègia Europa 2020).",
          "Sis grans objectius: desplegament de xarxes i serveis per garantir la connectivitat digital; desenvolupament de l'economia digital i internacionalització de les empreses; millora de l'administració electrònica i dels serveis públics digitals; confiança en l'àmbit digital; impuls de la R+D+i en TIC; inclusió i alfabetització digital i formació de professionals TIC.",
          "Es desplegava en plans específics (telecomunicacions, TIC en PIME, administració electrònica, confiança, R+D+i, inclusió digital, entre altres).",
          "Va ser substituïda per Espanya Digital 2025/2026. A l'examen convé saber-ne l'any, els objectius i la relació amb l'agenda europea.",
        ],
      },
      {
        points: [
          "Identificar-se és acreditar qui ets; signar és manifestar la voluntat i el consentiment sobre un contingut. La Llei 39/2015 separa els dos conceptes: identificació a l'art. 9 i signatura a l'art. 10.",
          "Sistemes d'identificació (LPAC art. 9): certificats qualificats de signatura, segells qualificats, sistemes de clau concertada (com Cl@ve) i qualsevol altre que l'Administració consideri vàlid.",
          "Art. 11 LPAC: amb caràcter general n'hi ha prou amb la identificació. Només cal signatura per formular sol·licituds, presentar declaracions responsables o comunicacions, interposar recursos, desistir d'accions i renunciar a drets.",
          "Signatura electrònica simple: dades en format electrònic associades a altres dades i que el signant utilitza per signar.",
          "Signatura avançada (eIDAS, art. 26): vinculada al signant de manera única, permet identificar-lo, creada amb dades que el signant pot utilitzar sota el seu control exclusiu i vinculada a les dades signades de manera que es detecti qualsevol modificació posterior.",
          "Signatura qualificada: signatura avançada creada amb un dispositiu qualificat de creació de signatura i basada en un certificat qualificat. Té efecte jurídic equivalent a la signatura manuscrita (art. 25.2). El segell electrònic és l'equivalent per a persones jurídiques.",
          "Factors d'autenticació: una cosa que saps (contrasenya), una cosa que tens (targeta o mòbil) i una cosa que ets (biometria). L'autenticació multifactor en combina almenys dos.",
        ],
        refs: [{ law: "lpac", articles: ["9", "10", "11"] }, { law: "eidas", articles: ["3", "25", "26"] }],
      },
      {
        points: [
          "Reglament (UE) 910/2014 (eIDAS), modificat pel Reglament (UE) 2024/1183 (eIDAS 2), que crea la Cartera Europea d'Identitat Digital que cada Estat membre ha d'oferir.",
          "Identificació electrònica: els estats notifiquen els seus sistemes, amb nivells de seguretat baix, substancial i alt, i es reconeixen mútuament per accedir a serveis públics d'altres estats.",
          "Serveis de confiança: signatures, segells i segells de temps electrònics; servei de lliurament electrònic certificat; certificats d'autenticació de llocs web. L'eIDAS 2 hi afegeix les declaracions electròniques d'atributs, l'arxivament electrònic i els llibres majors electrònics.",
          "Prestadors qualificats: supervisats per l'organisme nacional i publicats a la llista de confiança (TSL) de cada Estat. No es poden negar efectes jurídics a un document només perquè és electrònic (art. 25.1).",
          "Llei 6/2020: complementa l'eIDAS a Espanya. Deroga la Llei 59/2003, limita la vigència dels certificats qualificats a un màxim de 5 anys i regula la verificació de la identitat a distància.",
        ],
        refs: [{ law: "eidas", articles: ["3", "8", "13", "24", "25", "35", "41"] }, { law: "serveis-confianca", articles: ["4", "6", "7"] }],
      },
      {
        points: [
          "DNI electrònic: el regula el RD 1553/2005 i l'expedeix la Direcció General de la Policia des del 2006. Conté certificats d'autenticació i de signatura. El DNI 3.0 (2015) va afegir NFC, i el DNI 4.0 (2021) segueix el format europeu. L'app MiDNI permet portar-lo al mòbil.",
          "Certificats habituals: de persona física, de representant de persona jurídica, d'empleat públic, de seu electrònica i de segell electrònic. Emissors: FNMT-RCM, DGP i altres prestadors qualificats.",
          "Validació d'un certificat: comprovar la cadena de confiança fins a una autoritat arrel de confiança, la vigència i l'estat de revocació, amb llistes de revocació (CRL) o consulta en línia (OCSP).",
          "A l'Administració: plataforma @firma per validar signatures i certificats, servei web VALIDe, client AutoFirma i segell de temps TS@.",
          "Formats de signatura: CAdES (binari), XAdES (XML) i PAdES (PDF). Els perfils amb segell de temps i dades de validació (-T, -LT, -LTA) serveixen per conservar-les a llarg termini.",
        ],
        refs: [{ law: "actuacio-electronica", articles: ["15", "16", "17"] }],
      },
    ],
  },
  "b1-t7": {
    idea: "Protecció de dades amb dues normes que es llegeixen juntes, l'RGPD europeu i la LOPDGDD espanyola, més els drets digitals del títol X de la LOPDGDD i el nou Reglament europeu d'intel·ligència artificial. Preguntes típiques: principis, bases jurídiques, terminis (1 mes per als drets, 72 hores per a les violacions), quan cal DPD o avaluació d'impacte, i nivells de risc de l'IA.",
    parts: [
      {
        points: [
          "RGPD (Reglament (UE) 2016/679), aplicable des del 25 de maig de 2018. LOPDGDD (LO 3/2018): l'adapta i hi afegeix els drets digitals.",
          "Principis (art. 5): licitud, lleialtat i transparència; limitació de la finalitat; minimització de dades; exactitud; limitació del termini de conservació; integritat i confidencialitat; i responsabilitat proactiva (el responsable ho ha de complir i poder-ho demostrar).",
          "Bases jurídiques (art. 6): consentiment, execució d'un contracte, obligació legal, interessos vitals, missió d'interès públic o exercici de poders públics, i interès legítim (que les autoritats públiques no poden invocar en l'exercici de les seves funcions).",
          "Consentiment: lliure, específic, informat i inequívoc, amb una declaració o un acte afirmatiu clar. A Espanya, els menors el poden donar a partir dels 14 anys (LOPDGDD art. 7).",
          "Categories especials (art. 9), prohibides llevat d'excepcions: origen ètnic o racial, opinions polítiques, conviccions religioses o filosòfiques, afiliació sindical, dades genètiques, biomètriques per identificar unívocament, salut i vida o orientació sexual. Les dades penals tenen un règim propi (art. 10).",
        ],
        refs: [{ law: "rgpd", articles: ["5", "6", "7", "9"] }, { law: "lopdgdd", articles: ["7", "9"] }],
      },
      {
        points: [
          "Drets: informació (arts. 13-14, que la LOPDGDD permet donar per capes), accés (15), rectificació (16), supressió o dret a l'oblit (17), limitació del tractament (18), portabilitat (20), oposició (21) i a no ser objecte de decisions individuals automatitzades, inclosa l'elaboració de perfils (22).",
          "Exercici (art. 12): gratuït; resposta en un mes, prorrogable dos mesos més segons la complexitat i el nombre de sol·licituds, informant-ne l'interessat dins del primer mes.",
          "Portabilitat: rebre les dades en un format estructurat, d'ús comú i de lectura mecànica. Només s'aplica si el tractament es basa en el consentiment o en un contracte i es fa per mitjans automatitzats.",
          "Si el responsable no atén el dret, l'interessat pot reclamar a l'autoritat de control (AEPD o autonòmica).",
        ],
        refs: [{ law: "rgpd", articles: ["12", "15", "16", "17", "18", "20", "21", "22"] }],
      },
      {
        points: [
          "El responsable decideix les finalitats i els mitjans del tractament; l'encarregat tracta dades per compte seu, amb un contracte o acte jurídic (art. 28). Hi pot haver corresponsables (art. 26).",
          "Protecció de dades des del disseny i per defecte (art. 25). Seguretat adequada al risc (art. 32): pseudonimització, xifratge, resiliència i proves periòdiques. Les administracions apliquen les mesures de l'ENS (LOPDGDD, disposició addicional primera).",
          "Registre d'activitats de tractament (art. 30). Les entitats públiques l'han de fer públic per mitjans electrònics, amb l'inventari dels seus tractaments (LOPDGDD art. 31).",
          "Violacions de seguretat: notificació a l'autoritat de control sense dilació indeguda i com a molt tard en 72 hores (art. 33). Comunicació als afectats si hi ha alt risc per als seus drets (art. 34).",
          "Avaluació d'impacte (art. 35): obligatòria quan és probable un alt risc, sobretot en l'avaluació sistemàtica amb perfils que produeix efectes jurídics, el tractament a gran escala de categories especials i l'observació sistemàtica a gran escala d'una zona d'accés públic. Si el risc continua sent alt, cal consulta prèvia a l'autoritat (art. 36).",
        ],
        refs: [{ law: "rgpd", articles: ["24", "25", "28", "30", "32", "33", "34", "35", "36"] }, { law: "lopdgdd", articles: ["31"] }],
      },
      {
        points: [
          "Delegat de protecció de dades (arts. 37-39): obligatori per a autoritats i organismes públics, per a qui observa habitualment i sistemàticament interessats a gran escala i per a qui tracta a gran escala categories especials. La LOPDGDD (art. 34) hi afegeix més casos.",
          "Funcions del DPD: informar i assessorar, supervisar el compliment, assessorar en les avaluacions d'impacte, cooperar amb l'autoritat de control i actuar-hi com a punt de contacte.",
          "Garanties del DPD: no rep instruccions, no pot ser destituït ni sancionat per exercir les seves funcions i reporta al nivell jeràrquic més alt. Pot ser de plantilla o extern.",
          "Autoritats: Agència Espanyola de Protecció de Dades (autoritat administrativa independent) i autoritats autonòmiques com l'APDCAT. A la UE: Comitè Europeu de Protecció de Dades i, per a les institucions de la UE, el Supervisor Europeu.",
          "Sancions RGPD (art. 83): fins a 20 milions d'euros o el 4 % de la facturació anual mundial, o fins a 10 milions o el 2 % segons la infracció. A les administracions públiques, la LOPDGDD (art. 77) no hi aplica multes: es declara la infracció, s'imposen mesures i es poden proposar actuacions disciplinàries.",
        ],
        refs: [{ law: "rgpd", articles: ["37", "38", "39", "83"] }, { law: "lopdgdd", articles: ["34", "36", "77"] }],
      },
      {
        points: [
          "Títol X de la LOPDGDD (arts. 79-97). Entre d'altres: neutralitat d'Internet (80), accés universal (81), seguretat digital (82), educació digital (83), protecció dels menors a Internet (84), rectificació a Internet (85) i actualització d'informacions en mitjans digitals (86).",
          "Drets laborals digitals: intimitat i ús de dispositius digitals a la feina (87), desconnexió digital (88), intimitat davant la videovigilància i la gravació de sons (89) i davant la geolocalització (90), i drets digitals en la negociació col·lectiva (91).",
          "Altres: protecció de dades dels menors a Internet (92), dret a l'oblit en cercadors (93) i en xarxes socials (94), portabilitat en xarxes socials (95) i testament digital (96).",
          "Textos no normatius però citables: Carta de Drets Digitals d'Espanya (2021) i Declaració Europea sobre els Drets i Principis Digitals (2022).",
        ],
        refs: [{ law: "lopdgdd", articles: ["79", "80", "82", "87", "88", "89", "93", "96"] }],
      },
      {
        points: [
          "Reglament (UE) 2024/1689 (RIA): en vigor des de l'1 d'agost de 2024 i d'aplicació esglaonada. Les prohibicions i l'alfabetització en IA s'apliquen des del 2 de febrer de 2025; les obligacions dels models d'ús general, des del 2 d'agost de 2025; la majoria de la resta, des del 2 d'agost de 2026; i l'alt risc lligat a productes de l'annex I, des del 2 d'agost de 2027. Hi ha propostes de la Comissió per ajornar part d'aquest calendari, així que comprova la data vigent.",
          "Risc inacceptable, pràctiques prohibides (art. 5): manipulació subliminal o que explota vulnerabilitats, puntuació social, predicció de delictes basada només en perfils, extracció indiscriminada d'imatges facials, reconeixement d'emocions a la feina i a l'escola, categorització biomètrica per deduir dades sensibles i identificació biomètrica remota en temps real en espais públics amb finalitats policials (amb excepcions taxades).",
          "Alt risc (art. 6 i annex III): biometria, infraestructures crítiques, educació, ocupació, accés a serveis públics i privats essencials, aplicació de la llei, migració, justícia i processos democràtics. Requisits: gestió de riscos, governança de dades, documentació tècnica, registre d'esdeveniments, transparència, supervisió humana, exactitud, robustesa i ciberseguretat, avaluació de conformitat i marcatge CE.",
          "Els organismes públics que despleguen un sistema d'alt risc han de fer una avaluació d'impacte en els drets fonamentals (art. 27).",
          "Risc limitat, obligacions de transparència (art. 50): avisar que s'interactua amb una IA i marcar el contingut sintètic i les ultrafalsificacions. Risc mínim: codis de conducta voluntaris.",
          "Models d'IA d'ús general: documentació tècnica, política de drets d'autor i resum de les dades d'entrenament. Si tenen risc sistèmic, també avaluacions, notificació d'incidents greus i ciberseguretat.",
          "Governança: Oficina Europea d'IA, dins la Comissió, i Comitè Europeu d'IA. A Espanya, l'AESIA (Agència Espanyola de Supervisió de la Intel·ligència Artificial, amb seu a la Corunya). Sancions de fins a 35 milions d'euros o el 7 % de la facturació per pràctiques prohibides.",
        ],
        refs: [{ law: "ia", articles: ["3", "4", "5", "6", "27", "50", "99", "113"] }],
      },
    ],
  },
  "b1-t8": {
    idea: "Tres lleis clau per a qualsevol funcionari: la Llei 39/2015 (com es tramita un procediment, amb terminis, silenci, notificacions i recursos), la Llei 40/2015 (com s'organitza i funciona el sector públic) i el TREBEP (estatut del personal). Molta pregunta de test és literal de terminis i llistes.",
    parts: [
      {
        points: [
          "Interessats (art. 4): qui promou el procediment com a titular de drets o interessos legítims; qui té drets que poden resultar afectats per la decisió; i qui té interessos legítims afectats i s'hi persona abans de la resolució definitiva.",
          "Representació (art. 5): cal acreditar-la per formular sol·licituds, presentar declaracions responsables o comunicacions, interposar recursos, desistir d'accions i renunciar a drets. Es pot fer per apoderament apud acta o pel registre electrònic d'apoderaments (art. 6).",
          "Obligats a relacionar-se electrònicament (art. 14.2): persones jurídiques, entitats sense personalitat jurídica, professionals de col·legiació obligatòria en l'exercici de la professió, representants dels anteriors i empleats públics en els tràmits que fan per raó de la seva condició.",
          "Actes: motivació obligatòria en els casos de l'art. 35; eficàcia des de la data en què es dicten (art. 39). Nul·litat de ple dret (art. 47): lesionar drets susceptibles d'empara, òrgan manifestament incompetent per matèria o territori, contingut impossible, constituir delicte, prescindir totalment del procediment, entre altres. La resta d'infraccions comporten anul·labilitat (art. 48).",
          "Terminis (art. 30): els dies són hàbils per defecte (s'exclouen dissabtes, diumenges i festius); els mesos i anys es compten de data a data.",
          "Obligació de resoldre (art. 21): termini màxim fixat per la norma del procediment, sense passar de 6 mesos llevat que ho digui una llei o el dret de la UE; si no se'n fixa cap, 3 mesos.",
          "Silenci (art. 24): en procediments a sol·licitud de l'interessat, en general és estimatori. És desestimatori en el dret de petició, la transferència de facultats sobre domini o servei públic, les activitats que puguin danyar el medi ambient, la responsabilitat patrimonial i els procediments d'impugnació. En procediments d'ofici (art. 25): desestimació si eren favorables i caducitat si eren sancionadors o desfavorables.",
          "Notificacions (arts. 40-46): s'han de cursar en 10 dies des que es dicta l'acte. Les electròniques s'entenen rebutjades si passen 10 dies naturals sense accedir-hi (art. 43). Si no es poden practicar, es publica un anunci al BOE (art. 44).",
          "Recursos: d'alçada contra actes que no posen fi a la via administrativa, en un mes si l'acte és exprés, i resolució en 3 mesos (arts. 121-122); de reposició, potestatiu contra actes que posen fi a la via, en un mes, i resolució en un mes (arts. 123-124); extraordinari de revisió, per causes taxades (art. 125).",
        ],
        refs: [{ law: "lpac", articles: ["4", "5", "14", "21", "24", "25", "30", "43", "47", "48", "112", "121", "122", "123", "124", "125"] }],
      },
      {
        points: [
          "Fases del procediment: iniciació, ordenació, instrucció i finalització.",
          "Iniciació: d'ofici (per pròpia iniciativa, ordre superior, petició raonada o denúncia) o a sol·licitud de l'interessat. Si la sol·licitud és incompleta, es dona un termini de 10 dies per esmenar-la (art. 68). Es poden adoptar mesures provisionals (art. 56).",
          "Instrucció: al·legacions, prova (de 10 a 30 dies, art. 77), informes (10 dies, art. 80), tràmit d'audiència (de 10 a 15 dies, art. 82) i informació pública (mínim 20 dies, art. 83).",
          "Finalització: resolució (art. 88), desistiment i renúncia (art. 94), caducitat per paralització imputable a l'interessat, amb un avís previ de 3 mesos (art. 95), i impossibilitat material. Tramitació simplificada: es resol en 30 dies (art. 96).",
          "Sancionador (art. 85): si l'infractor reconeix la responsabilitat o paga voluntàriament, s'apliquen reduccions d'almenys el 20 % cadascuna, i són acumulables.",
          "Tramitació electrònica: registre electrònic general (art. 16); arxiu electrònic únic (art. 17); expedient electrònic (art. 70); còpies autèntiques (art. 27); dret a no aportar documents que ja té l'Administració o que ha elaborat ella mateixa (art. 28). Una sol·licitud presentada en dia inhàbil es considera presentada a la primera hora del primer dia hàbil següent (art. 31).",
        ],
        refs: [{ law: "lpac", articles: ["16", "17", "27", "28", "31", "56", "68", "70", "77", "82", "83", "85", "88", "95", "96"] }],
      },
      {
        points: [
          "Principis d'actuació (art. 3): servei efectiu als ciutadans, simplicitat, participació, objectivitat, transparència, racionalització, bona fe, confiança legítima, lleialtat institucional, eficàcia, eficiència, economia i cooperació, col·laboració i coordinació.",
          "Competència: és irrenunciable. Tècniques per alterar-ne l'exercici: delegació (art. 9; no es poden delegar, per exemple, les disposicions de caràcter general ni la resolució de recursos contra actes del mateix òrgan delegat), avocació (art. 10), encàrrec de gestió d'activitats materials o tècniques (art. 11), delegació de signatura (art. 12) i suplència (art. 13).",
          "Abstenció i recusació (arts. 23-24): interès personal, parentiu, amistat íntima o enemistat manifesta, haver intervingut com a perit o testimoni, o relació de servei.",
          "Òrgans col·legiats (arts. 15-22): per constituir-se vàlidament cal el president, el secretari i almenys la meitat dels membres. Poden reunir-se i adoptar acords a distància.",
          "Convenis (arts. 47-53): no són contractes. Duració màxima de 4 anys, prorrogable fins a 4 anys més.",
          "Responsabilitat patrimonial (arts. 32-37): cal un dany efectiu, avaluable econòmicament i individualitzat, causat pel funcionament normal o anormal dels serveis públics i que no hi hagi força major. L'Administració pot exercir l'acció de regrés contra el personal si hi ha dol, culpa o negligència greus. La reclamació es presenta en el termini d'un any.",
          "Potestat sancionadora (arts. 25-31): legalitat, irretroactivitat, tipicitat, responsabilitat, proporcionalitat, prescripció i non bis in idem. Si la llei no en diu res, les infraccions prescriuen als 3 anys (molt greus), 2 anys (greus) i 6 mesos (lleus).",
          "Funcionament electrònic (arts. 38-46): seu electrònica, portal d'internet, segell electrònic, actuació administrativa automatitzada (art. 41), intercanvi de dades en entorns tancats i arxiu electrònic.",
        ],
        refs: [{ law: "lrjsp", articles: ["3", "9", "10", "11", "17", "23", "32", "41", "47", "49"] }],
      },
      {
        points: [
          "Administració General de l'Estat: òrgans superiors (ministres i secretaris d'Estat) i òrgans directius (sotssecretaris, secretaris generals, secretaris generals tècnics, directors generals i sotsdirectors generals). Administració perifèrica: delegats del Govern a les comunitats autònomes i subdelegats a les províncies.",
          "Sector públic institucional estatal (art. 84): organismes públics (organismes autònoms i entitats públiques empresarials), autoritats administratives independents, societats mercantils estatals, consorcis, fundacions del sector públic, fons sense personalitat jurídica i universitats públiques no transferides.",
          "Els organismes públics es creen per llei, amb un pla d'actuació inicial. Tots consten a l'Inventari d'Entitats del Sector Públic i se'n supervisa l'eficàcia.",
          "Relacions interadministratives (arts. 140 i seg.): principis de lleialtat institucional, col·laboració, cooperació, coordinació i eficiència.",
          "Òrgans de cooperació (art. 145): Conferència de Presidents, conferències sectorials, comissions bilaterals de cooperació i comissions territorials de coordinació. Les administracions s'han de facilitar les dades que tenen sobre els interessats (art. 155).",
        ],
        refs: [{ law: "lrjsp", articles: ["55", "62", "84", "88", "140", "141", "145", "155"] }],
      },
      {
        points: [
          "Classes de personal (TREBEP art. 8): funcionaris de carrera, funcionaris interins, personal laboral (fix, per temps indefinit o temporal) i personal eventual (de confiança o assessorament especial, que cessa amb l'autoritat que el nomena).",
          "Interins (art. 10): per a places vacants (màxim 3 anys), substitució transitòria del titular, execució de programes temporals (màxim 3 anys, ampliable 12 mesos) o excés o acumulació de tasques (màxim 9 mesos dins d'un període de 18).",
          "Grups (art. 76): A1 i A2 (títol universitari de grau), B (tècnic superior), C1 (batxillerat o tècnic) i C2 (graduat en ESO). El cos de GSI és del subgrup A2.",
          "Accés (arts. 55-62): igualtat, mèrit i capacitat, publicitat, transparència, imparcialitat i professionalitat dels òrgans de selecció. Sistemes: oposició, concurs oposició i, excepcionalment, concurs. Requisits generals: nacionalitat, 16 anys, capacitat, no estar separat ni inhabilitat i titulació.",
          "La condició de funcionari s'adquireix amb la superació del procés, el nomenament publicat, el jurament o promesa i la presa de possessió (art. 62). Es perd per renúncia, pèrdua de la nacionalitat, jubilació total, separació disciplinària o inhabilitació (art. 63).",
          "Situacions (art. 85): servei actiu, serveis especials, servei en altres administracions, excedència (voluntària per interès particular, que requereix 5 anys de serveis previs; per agrupació familiar; per cura de familiars; per violència de gènere o terrorista) i suspensió de funcions.",
          "Deures (arts. 52-54): codi de conducta, principis ètics i de conducta. Faltes molt greus, greus i lleus. Sancions (art. 96): separació del servei, acomiadament, suspensió ferma de fins a 6 anys, trasllat forçós, demèrit i apercebiment.",
        ],
        refs: [{ law: "trebep", articles: ["8", "9", "10", "12", "52", "55", "56", "57", "62", "63", "76", "85", "89", "96"] }],
      },
    ],
  },
  "b1-t9": {
    idea: "Peces concretes de l'administració digital: on es relaciona el ciutadà amb l'Administració (seu, portal, PAG, Carpeta Ciutadana), com es tramita electrònicament (registre, notificació, arxiu), les dades obertes i els dos esquemes nacionals, el de Seguretat (ENS) i el d'Interoperabilitat (ENI), amb les guies CCN-STIC que els despleguen.",
    parts: [
      {
        points: [
          "Seu electrònica (LRJSP art. 38): adreça electrònica, de titularitat d'una administració, a través de la qual els ciutadans accedeixen als serveis. El titular respon de la integritat, la veracitat i l'actualització de la informació. Es crea per resolució publicada i s'identifica amb un certificat qualificat de lloc web.",
          "Portal d'internet (art. 39): punt d'accés electrònic d'una administració que dona accés a la informació publicada i, si escau, a la seu.",
          "Punt d'Accés General electrònic (RD 203/2021, art. 7): administracion.gob.es, porta d'entrada a l'Administració General de l'Estat, amb la seva seu associada. La Carpeta Ciutadana (art. 8) és l'àrea personalitzada on es consulten expedients, notificacions i dades.",
          "Canals d'assistència (art. 4): presencial, portals, xarxes socials, telefònic, correu electrònic i qualsevol altre que es determini. Els funcionaris habilitats poden identificar i signar per l'interessat que no té mitjans.",
          "Principis del RD 203/2021 (art. 2): neutralitat tecnològica i adaptabilitat, accessibilitat, facilitat i simplicitat d'ús, interoperabilitat, proporcionalitat, personalització i proactivitat.",
        ],
        refs: [{ law: "lrjsp", articles: ["38", "39"] }, { law: "actuacio-electronica", articles: ["2", "4", "7", "8", "9", "11"] }],
      },
      {
        points: [
          "Identificació i signatura dels interessats (LPAC arts. 9-11) i de les administracions (LRJSP arts. 40-43): segell electrònic, codi segur de verificació (CSV) i signatura del personal.",
          "Registre (LPAC art. 16): cada administració té un registre electrònic general interoperable. Les oficines d'assistència en matèria de registres digitalitzen el paper, i el Sistema d'Interconnexió de Registres (SIR) intercanvia els assentaments entre administracions. Es lliura un rebut amb la data i l'hora.",
          "Notificació electrònica (LPAC arts. 41-43): per compareixença a la seu o a la Direcció Electrònica Habilitada única (DEHú). S'envia un avís al dispositiu o al correu. Es considera rebutjada si passen 10 dies naturals sense accedir-hi.",
          "Còpies autèntiques (art. 27) i validesa dels documents electrònics (art. 26): han d'incloure dades d'identificació, metadades i, si escau, signatura. El CSV permet comprovar-ne l'autenticitat a la seu.",
          "Arxiu (art. 17): arxiu electrònic únic dels documents dels procediments finalitzats, en formats que garanteixin l'autenticitat, la integritat i la conservació. Solucions de l'Estat: InSide (expedient i document) i Archive.",
        ],
        refs: [{ law: "lpac", articles: ["16", "17", "26", "27", "41", "43"] }, { law: "actuacio-electronica", articles: ["37", "38", "40", "42", "43"] }],
      },
      {
        points: [
          "Llei 37/2007 sobre reutilització de la informació del sector públic, adaptada a la Directiva (UE) 2019/1024 de dades obertes. Reutilitzar és usar la informació, amb finalitat comercial o no, per a un propòsit diferent del servei públic per al qual es va generar.",
          "Principis: reutilització per defecte, gratuïtat o com a màxim el cost marginal (art. 7), formats oberts i de lectura mecànica (art. 5) i prohibició dels drets exclusius (art. 6).",
          "Modalitats (art. 4): sense condicions, amb condicions generals (llicències tipus) o amb sol·licitud prèvia. Les sol·licituds es resolen en 20 dies, ampliables 20 més (art. 10).",
          "Conjunts de dades d'alt valor (art. 3 ter i Reglament d'Execució (UE) 2023/138): geoespacials, observació de la Terra i medi ambient, meteorològics, estadístics, de societats i de mobilitat. S'han d'oferir gratis, per API i amb descàrrega massiva.",
          "Portals: datos.gob.es (Iniciativa Aporta) i data.europa.eu. Model de 5 estrelles de Berners-Lee: ★ a la web amb llicència oberta, ★★ estructurat, ★★★ format no propietari (CSV), ★★★★ URI/RDF, ★★★★★ dades enllaçades. NTI de reutilització amb el vocabulari DCAT-AP.",
        ],
        refs: [{ law: "reutilitzacio", articles: ["1", "3", "3 ter", "4", "5", "7", "10"] }],
      },
      {
        points: [
          "RD 311/2022 (deroga el RD 3/2010). S'aplica a tot el sector públic i als sistemes dels proveïdors privats que hi presten serveis.",
          "Principis bàsics (arts. 5-11): seguretat com a procés integral, gestió basada en els riscos, prevenció, detecció, resposta i conservació, línies de defensa, vigilància contínua i reavaluació periòdica, i diferenciació de responsabilitats.",
          "Requisits mínims (arts. 12-27): organització del procés de seguretat, anàlisi de riscos, gestió de personal, professionalitat, control d'accessos, protecció de les instal·lacions, adquisició de productes, mínim privilegi, integritat i actualització, protecció de la informació emmagatzemada i en trànsit, prevenció davant altres sistemes, registre d'activitat, incidents, continuïtat i millora contínua.",
          "Rols (art. 13): responsable de la informació, del servei, de la seguretat i del sistema. El responsable de la seguretat ha de ser diferent del responsable del sistema.",
          "Dimensions: confidencialitat, integritat, traçabilitat, autenticitat i disponibilitat. Categoria del sistema (art. 40 i annex I): bàsica, mitjana o alta, segons el nivell més alt de qualsevol dimensió.",
          "Annex II: mesures agrupades en marc organitzatiu [org], marc operacional [op] i mesures de protecció [mp], amb reforços segons la categoria. Declaració d'aplicabilitat i perfils de compliment específics (art. 30).",
          "Conformitat (arts. 31 i 38): categoria bàsica, autoavaluació i declaració de conformitat; mitjana i alta, auditoria i certificació de conformitat. Auditoria ordinària almenys cada 2 anys i extraordinària si hi ha canvis substancials. Informe de l'estat de la seguretat (art. 32) i notificació d'incidents al CCN-CERT (art. 33).",
        ],
        refs: [{ law: "ens", articles: ["2", "5", "12", "13", "14", "28", "30", "31", "32", "33", "38", "40"] }],
      },
      {
        points: [
          "RD 4/2010. Objectiu: que els sistemes de les administracions puguin intercanviar informació i reutilitzar-la.",
          "Principis (arts. 4-7): la interoperabilitat com a qualitat integral, el seu caràcter multidimensional (organitzativa, semàntica i tècnica, i també temporal per a la conservació) i l'enfocament de solucions multilaterals.",
          "Elements: inventaris d'informació administrativa (SIA i DIR3, art. 9), actius semàntics (art. 10), estàndards oberts (art. 11), infraestructures i serveis comuns (art. 12), Xarxa SARA (art. 13), hora oficial (art. 15), llicenciament i directoris d'aplicacions reutilitzables (arts. 16-17), validació de signatures (art. 20) i conservació de documents (art. 21).",
          "Normes Tècniques d'Interoperabilitat: catàleg d'estàndards, document electrònic, digitalització, expedient electrònic, política de signatura i segell, protocols d'intermediació de dades, relació de models de dades, política de gestió de documents, requisits de connexió a la Xarxa SARA, còpia autèntica i conversió, model d'intercanvi d'assentaments registrals (SICRES) i reutilització de recursos d'informació.",
          "Metadades mínimes obligatòries del document electrònic: identificador, òrgan, data de captura, origen (ciutadà o administració), estat d'elaboració, format, tipus documental i tipus de signatura.",
        ],
        refs: [{ law: "eni", articles: ["4", "6", "9", "10", "11", "13", "16", "17", "20", "21", "23"] }],
      },
      {
        points: [
          "Les guies CCN-STIC les publica el Centre Criptològic Nacional, adscrit al CNI. La sèrie 800 desplega l'ENS.",
          "Les més preguntades: 801 (responsabilitats i funcions), 802 (auditoria), 803 (valoració dels sistemes), 804 (mesures d'implantació), 805 (política de seguretat), 806 (pla d'adequació), 808 (verificació del compliment), 809 (declaració i certificació de conformitat), 817 (gestió de ciberincidents) i 824 (informe de l'estat de la seguretat). Comprova la numeració al portal del CCN, perquè la sèrie s'actualitza sovint.",
          "Eines del CCN relacionades: PILAR (anàlisi de riscos MAGERIT), INES (informe de l'estat de la seguretat), LUCIA (gestió d'incidents), CLARA (compliment de configuració) i microCLAUDIA o CARMEN (detecció).",
          "El CCN-CERT és el CERT governamental de referència per al sector públic. S'hi notifiquen els incidents d'acord amb la guia 817 i la nomenclatura de perillositat i impacte.",
        ],
        refs: [{ law: "ens", articles: ["29", "33"] }],
      },
    ],
  },
  "b1-t10": {
    idea: "Com cooperen les administracions per no duplicar sistemes: òrgans de governança TIC (CETIC, Agència Estatal d'Administració Digital, CMAD), la xarxa SARA que les connecta i el catàleg de serveis comuns (Cl@ve, @firma, TS@, DIR3, SIA, FACe, intermediació de dades) que tothom reutilitza.",
    parts: [
      {
        points: [
          "Marc: relacions interadministratives de la LRJSP (arts. 140 i seg.), conferències sectorials i convenis. En administració digital, la Comissió Sectorial d'Administració Electrònica coordina l'Estat, les comunitats autònomes i les entitats locals.",
          "Governança a l'Administració General de l'Estat (RD 1125/2024): Comissió d'Estratègia TIC (CETIC, art. 3), presidida per la persona titular del Ministeri per a la Transformació Digital i de la Funció Pública, que fixa les línies estratègiques i declara els serveis transversals.",
          "Agència Estatal d'Administració Digital (art. 4): substitueix l'antiga Secretaria General d'Administració Digital, coordina les unitats TIC i presta els serveis comuns i transversals.",
          "Comissió Ministerial d'Administració Digital (CMAD, art. 5) a cada ministeri, presidida per la persona titular de la Sotssecretaria, que planifica i prioritza les necessitats digitals del departament. Plans d'acció departamentals (art. 11).",
          "Instruments: convenis, plans conjunts, catàleg de serveis i centres de transferència de tecnologia. La Llei 40/2015 (art. 155) obliga les administracions a transmetre's les dades dels interessats que necessitin.",
        ],
        refs: [{ law: "administracio-digital", articles: ["3", "4", "5", "8", "11"] }, { law: "lrjsp", articles: ["140", "145", "155"] }],
      },
      {
        points: [
          "Xarxa SARA (Sistemes d'Aplicacions i Xarxes per a les Administracions): xarxa privada i segura que connecta els ministeris, les comunitats autònomes, les entitats locals (a través de les xarxes autonòmiques) i les institucions europees (xarxa TESTA).",
          "Base legal: ENI art. 13 (xarxa de comunicacions de les administracions) i NTI de requisits de connexió a la Xarxa SARA. També preveu un pla de direccionament comú (art. 14).",
          "Permet l'intercanvi d'informació i l'accés als serveis comuns (intermediació, registre, validació) sense passar per Internet obert, amb qualitat de servei i seguretat d'acord amb l'ENS.",
          "La gestiona l'Agència Estatal d'Administració Digital. Cada organisme s'hi connecta per una àrea de connexió.",
        ],
        refs: [{ law: "eni", articles: ["12", "13", "14"] }],
      },
      {
        points: [
          "Cl@ve: plataforma comuna d'identificació i signatura. Modalitats: Cl@ve PIN (clau d'un sol ús), Cl@ve permanent (usuari, contrasenya i codi d'un sol ús), Cl@ve Mòbil (app), certificat electrònic i DNIe, i signatura al núvol. Està connectada al node eIDAS per a ciutadans de la UE.",
          "@firma: plataforma multi-PKI de validació de certificats i signatures. Té el client AutoFirma per signar i el servei web VALIDe.",
          "TS@: autoritat de segellat de temps de l'Administració, sincronitzada amb l'hora oficial del Reial Institut i Observatori de l'Armada.",
          "DIR3: Directori Comú d'Unitats Orgàniques i Oficines, amb un codi únic per a cada unitat i oficina de totes les administracions. S'usa a FACe, SIR i Notific@.",
          "SIA: Sistema d'Informació Administrativa, inventari de procediments i serveis amb un codi SIA per a cadascun.",
          "FACe: punt general d'entrada de factures electròniques de l'Administració General de l'Estat (Llei 25/2013), en format Facturae, connectat al registre comptable de factures.",
        ],
        refs: [{ law: "eni", articles: ["9", "15", "20"] }],
      },
      {
        points: [
          "Plataforma d'Intermediació de Dades: serveis de verificació i consulta de dades (identitat, residència, titulacions, estar al corrent amb Hisenda i la Seguretat Social, cadastre, entre altres) en lloc de demanar papers al ciutadà.",
          "Base legal: dret a no aportar documents que ja té l'Administració (LPAC art. 28). La consulta es presumeix autoritzada si l'interessat no s'hi oposa expressament, tret que una llei especial exigeixi consentiment exprés.",
          "Funcionament: mitjançant protocols estàndard (NTI de protocols d'intermediació, SCSP) per la Xarxa SARA, amb traçabilitat de cada consulta i la seva finalitat.",
          "Plataformes de validació: @firma i VALIDe per a certificats i signatures, verificació de CSV a les seus i validació dels certificats de seu i de segell (ENI art. 20; RD 203/2021 art. 16).",
        ],
        refs: [{ law: "lpac", articles: ["28"] }, { law: "actuacio-electronica", articles: ["16"] }, { law: "eni", articles: ["20"] }],
      },
      {
        points: [
          "LRJSP art. 157: les administracions posen a disposició de les altres les aplicacions de què són titulars i, abans d'adquirir-ne una de nova, consulten si n'hi ha alguna de reutilitzable. Art. 158: directori general d'aplicacions (Centre de Transferència de Tecnologia).",
          "Serveis declarats transversals (RD 1125/2024, art. 9): els declara la CETIC a proposta de l'Agència, i el seu ús és obligatori i substitueix els mitjans propis. L'Agència manté el Catàleg de Mitjans i Serveis Comuns.",
          "Serveis comuns típics: GEISER, ORVE i SIR (registre), Notific@ i DEHú (notificació), InSide i Archive (expedient i arxiu), Port@firmas (circuit de signatura), REA (apoderaments), Habilit@ (funcionaris habilitats), Cl@ve, @firma, FACe i Plataforma d'Intermediació.",
          "Llicència recomanada per alliberar codi de l'Administració: EUPL (European Union Public Licence), compatible amb altres llicències lliures (ENI art. 16).",
        ],
        refs: [{ law: "lrjsp", articles: ["157", "158"] }, { law: "administracio-digital", articles: ["9"] }, { law: "eni", articles: ["16", "17"] }],
      },
    ],
  },
};
