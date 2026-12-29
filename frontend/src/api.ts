import type { MemoryPart, UploadedMemory } from "./tfm/content";

export type Role = "admin" | "germa" | "usuari";
export interface Profile { first_name: string; last_name: string; email: string; phone: string }
export interface User extends Profile {
  id: number; username: string; role: Role;
  calendar_only?: boolean; // entrada amb l'enllaç personal del calendari: només pot fer servir el calendari
}
export type LoginStep = "mfa_required" | "mfa_setup";
export interface Passkey { id: number; label: string; created_at: string | null }
export interface MenuItem { id: number; name: string; url: string }
export interface Access {
  site_ids: number[]; agent_ids: number[]; work_agent_ids: number[]; content_ids: number[];
}
export interface Verse { id: number; text: string; created_at: string | null }
export interface VerseSettings { max_length: number; font_large: number; font_small: number }
export interface CustomNeed {
  id: number; slug: string; name: string; tagline: string; what: string;
  services: { name: string; why: string }[]; custom: true;
}
export interface GciHighlight { id: number; topic: string; part: number; text: string; created_at: string | null }
export interface GciTestQuestion { question: string; options: string[]; correct: number; explanations: string[]; topic: string }
export interface AwsExamQuestion extends GciTestQuestion { domain: string }
export interface AwsExamMiss extends AwsExamQuestion { id: number; created_at: string | null }
export interface PhrasalExample { en: string; ca: string } // «I [gave up] coffee»: el verb va entre claudàtors
export interface PhrasalCard { box: number; due: string; seen: number; started: string | null }
export interface PhrasalVerb {
  key: string; verb: string; forms: string[]; group: string; type: "S" | "N" | "I"; meaning: string;
  examples: PhrasalExample[]; own: boolean; card: PhrasalCard | null;
}
export interface PrepositionQuestion { text: string; answer: "at" | "in" | "on" | "res"; why: string; section: number }
export interface PrepositionRule { word: string; place: string; time: string; avoid: string }
export interface PrepositionsGuide {
  title: string; rules: PrepositionRule[]; sections: { number: number; title: string; text: string }[]; questions: PrepositionQuestion[];
  translations: PhrasalExample[];
}
export interface GlossaryTerm { term: string; meaning: string; aliases: string[] }
export interface SavedAnswer { id: number; question: string; answer: string; created_at: string | null }
export interface Content { id: number; name: string; url: string; roles: string[] }
export interface Site { id: number; name: string; url: string; status: string; notes: string }
export interface Agent {
  id: number; name: string; kind: string; enabled: boolean; site_id: number | null;
  config: Record<string, unknown>; can_work?: boolean;
}

export type CyranoKind = "speech" | "stage" | "text" | "title" | "note";
export interface CyranoLine {
  id: number; act: number; scene: number; kind: CyranoKind;
  speaker: string | null; stamp: string | null; text: string; reviewed?: boolean;
}
export interface CyranoRevision {
  id: number; speaker: string | null; kind: CyranoKind; text: string; stamp: string | null;
  edited_by: string | null; edited_at: string | null;
}
export interface CyranoOutline {
  acts: { act: number; title: string; scenes: number[] }[];
  speakers: { name: string; lines: number }[];
  unreviewed: number; // línies que encara no tenen el xec verd
}

// Despesa dels assistents d'estudi en el període de facturació d'AWS (euros amb IVA; dates AAAA-MM-DD).
export interface StudySpending { shown: boolean; parts: { chat: number; generated: number; voice: number; before: number }; euros: number; since: string; until: string; complete: boolean; questions: number; questions_since: string; per_question: number | null }
// Costos d'AWS (dòlars, com a la consola). `month` és el primer dia del mes; `project` buit, si no se sap de qui és.
export interface CostLine { month: string; project: string; service: string; usage: string; dollars: number; deduced: boolean }
export interface AwsCosts {
  projects: { key: string; name: string }[];
  lines: CostLine[]; // consum, abans de crèdits i impostos
  charges: { month: string; kind: string; dollars: number }[]; // tot, per tipus de càrrec
  fetched_at: string; next_at: string;
  fresh: boolean; // false: AWS no ha respost i són els últims que es van llegir
  dollars_per_euro: number;
}
export interface TutorModel {
  key: string; name: string; summary: string; price_in: number; price_out: number; // dòlars per milió de tokens
  question_cost: number; // dòlars, aproximats, d'una pregunta normal
  in_eu: boolean;
  open: boolean; // si AWS el deixa fer servir en aquest compte
}
export interface StudyDocument { id: number; filename: string; enabled: boolean; chars: number; created_at: string }
export interface StudySource { key: string; title: string; detail: string; enabled: boolean; fixed: boolean; url: string }
export interface StudyArea { area: string; sources: StudySource[]; documents: StudyDocument[] }
export interface TfmMemoryVersion { id: number; filename: string; saved_at: string | null; created_at: string; active: boolean }

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Qui torna a fer entrar l'usuari quan la sessió caduca (dura unes hores) amb la pàgina oberta. Ho posa AuthProvider.
let signInAgain: (() => Promise<void>) | null = null;
export function onSessionExpired(handler: (() => Promise<void>) | null) { signInAgain = handler; }

/** `fetch` a l'API. Si la sessió ha caducat, espera que l'usuari torni a entrar i repeteix la petició: no es perd res. */
export async function send(path: string, init: RequestInit): Promise<Response> {
  const go = () => fetch(`/api/v1${path}`, { credentials: "same-origin", ...init });
  const res = await go();
  if (res.status !== 401 || !signInAgain || path.startsWith("/auth/")) return res;
  await signInAgain();
  return go();
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const sent = body ? JSON.stringify(body) : undefined;
  const res = await send(path, {
    method,
    // La capçalera personalitzada fa de protecció CSRF: el backend la exigeix a les escriptures.
    // El hash el demana CloudFront a les rutes lentes dels tutors (vegeu bodyHash).
    headers: { "X-Requested-With": "acalpere", ...(sent ? { "Content-Type": "application/json", ...(await bodyHash(sent)) } : {}) },
    body: sent,
  }).catch(() => {
    throw new ApiError(0, "No s'ha pogut connectar amb el servidor.");
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.error ?? data.detail;
    throw new ApiError(res.status, typeof detail === "string" ? detail : "Error inesperat");
  }
  return data as T;
}

export type StudyMode = "aws" | "tfm" | "gci" | "phrasal" | "prepositions";

/**
 * Resposta del tutor a mesura que s'escriu: `onText` rep tot el text que hi ha fins ara. Torna la resposta sencera, o
 * `null` si aquesta via no funciona (llavors es demana sencera per la de sempre).
 */
export async function streamTutor(mode: StudyMode, question: unknown, onText: (soFar: string) => void, signal?: AbortSignal): Promise<string | null> {
  const body = JSON.stringify(question);
  const res = await send(`/${mode}/tutor/stream`, {
    method: "POST",
    headers: { "X-Requested-With": "acalpere", "Content-Type": "application/json", ...(await bodyHash(body)) },
    body,
    signal,
  }).catch(() => null);
  if (!res) return null;
  if (!res.ok) {
    // Un error de l'aplicació porta `error` i s'ensenya; qualsevol altre és de la infraestructura.
    const data = await res.json().catch(() => ({}));
    if (res.status !== 404 && typeof data.error === "string") throw new ApiError(res.status, data.error);
    return null;
  }
  if (!res.body) return null;
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return null; // s'ha tallat abans del final
      const lines = (rest + value).split("\n");
      rest = lines.pop()!;
      const before = text;
      for (const line of lines) {
        const event = JSON.parse(line) as { t?: string; done?: boolean; error?: string };
        if (event.error) return null;
        if (event.done) return text.trim();
        text += event.t ?? "";
      }
      if (text !== before && text.trim()) onText(text.trimStart());
    }
  } catch {
    return null;
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}

// CloudFront signa la petició cap a la Lambda i necessita el hash del cos (només hi ha `subtle` amb https o localhost).
async function bodyHash(body: string): Promise<Record<string, string>> {
  if (!globalThis.crypto?.subtle) return {};
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
  return { "x-amz-content-sha256": [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("") };
}

// Desperta el servidor del tutor abans de la primera pregunta: si fa estona que no es fa servir, arrencar costa uns segons.
const WARM_EVERY = 4 * 60_000;
let warmedAt = -Infinity;
export function warmTutor(mode: StudyMode) {
  if (performance.now() - warmedAt < WARM_EVERY) return;
  warmedAt = performance.now();
  void fetch(`/api/v1/${mode}/tutor/stream`, { credentials: "same-origin" }).catch(() => undefined);
}

export const api = {
  login: (usuari: string, clau: string) =>
    request<{ status: LoginStep }>("POST", "/auth/login", { usuari, clau }),
  mfa: (code: string) => request<User>("POST", "/auth/mfa", { code }),
  mfaSetup: () => request<{ secret: string; uri: string }>("POST", "/auth/mfa/setup"),
  mfaEnable: (code: string) => request<User>("POST", "/auth/mfa/enable", { code }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  passkeyLoginOptions: () => request<Record<string, any>>("POST", "/auth/passkey/options"),
  passkeyLogin: (credential: unknown) => request<User>("POST", "/auth/passkey/login", { credential }),
  reverifyCode: (code: string) => request<unknown>("POST", "/auth/reverify/code", { code }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  reverifyPasskeyOptions: () => request<Record<string, any>>("POST", "/auth/reverify/passkey/options"),
  reverifyPasskey: (credential: unknown) => request<unknown>("POST", "/auth/reverify/passkey", { credential }),
  passkeys: () => request<Passkey[]>("GET", "/auth/passkeys"),
  passkeyRegisterOptions: () => request<Record<string, any>>("POST", "/auth/passkeys/options"),
  passkeyRegister: (credential: unknown, label: string) =>
    request<Passkey>("POST", "/auth/passkeys", { credential, label }),
  passkeyDelete: (id: number) => request<void>("DELETE", `/auth/passkeys/${id}`),
  awsTutor: (q: { service?: string; concept?: string; question: string; history: { role: "user" | "assistant"; text: string }[]; level?: string }) =>
    request<{ answer: string }>("POST", "/aws/tutor", q),
  awsExplain: (topic: string, level: string) =>
    request<{ answer: string }>("POST", "/aws/explain", { topic, level }),
  awsQuiz: (topic: string, level: string, count: number) =>
    request<{ cards: { question: string; answer: string }[] }>("POST", "/aws/quiz", { topic, level, count }),
  awsNeeds: () => request<CustomNeed[]>("GET", "/aws/needs"),
  createAwsNeed: (name: string) => request<CustomNeed>("POST", "/aws/needs", { name }),
  deleteAwsNeed: (id: number) => request<void>("DELETE", `/aws/needs/${id}`),
  awsMarks: () => request<Record<string, number>>("GET", "/aws/marks"),
  setAwsMark: (key: string, level: number) => request<Record<string, number>>("PUT", "/aws/marks", { key, level }),
  awsSaved: () => request<SavedAnswer[]>("GET", "/aws/saved"),
  saveAwsAnswer: (question: string, answer: string) => request<SavedAnswer>("POST", "/aws/saved", { question, answer }),
  deleteAwsSaved: (id: number) => request<void>("DELETE", `/aws/saved/${id}`),
  tfmTutor: (q: { topic?: string; concept?: string; question: string; history: { role: "user" | "assistant"; text: string }[]; level?: string; images?: string[]; images_again?: boolean }) =>
    request<{ answer: string }>("POST", "/tfm/tutor", q),
  tfmExplain: (topic: string, level: string) =>
    request<{ answer: string }>("POST", "/tfm/explain", { topic, level }),
  tfmQuiz: (topic: string, level: string, count: number) =>
    request<{ cards: { question: string; answer: string }[] }>("POST", "/tfm/quiz", { topic, level, count }),
  tfmMarks: () => request<Record<string, number>>("GET", "/tfm/marks"),
  setTfmMark: (key: string, level: number) => request<Record<string, number>>("PUT", "/tfm/marks", { key, level }),
  studyDocuments: () => request<StudyArea[]>("GET", "/study/documents"),
  addStudyDocument: (area: string, filename: string, sections: { title: string; text: string }[]) =>
    request<StudyDocument>("POST", `/study/${area}/documents`, { filename, sections }),
  setStudyDocument: (id: number, enabled: boolean) => request<void>("PUT", `/study/documents/${id}`, { enabled }),
  removeStudyDocument: (id: number) => request<void>("DELETE", `/study/documents/${id}`),
  setStudySource: (area: string, key: string, enabled: boolean) => request<void>("PUT", `/study/${area}/sources/${key}`, { enabled }),
  tfmMemory: () => request<UploadedMemory | null>("GET", "/tfm/memory"),
  tfmMemoryVersions: () => request<TfmMemoryVersion[]>("GET", "/tfm/memory/versions"),
  tfmMemoryGlossary: () => request<GlossaryTerm[]>("GET", "/tfm/memory/glossary"),
  uploadTfmMemory: (memory: { filename: string; saved_at: string; sections: unknown[]; figures: unknown[] }) =>
    request<{ id: number }>("POST", "/tfm/memory", memory),
  putTfmFigure: (id: number, file: string, png: string) => request<void>("PUT", `/tfm/memory/${id}/figures/${file}`, { png }),
  activateTfmMemory: (id: number) => request<void>("POST", `/tfm/memory/${id}/activate`),
  useOriginalTfmMemory: () => request<void>("DELETE", "/tfm/memory/active"),
  reviewTfmPart: (id: number, body: { part: string; items: unknown[] }) =>
    request<{ items: unknown[]; changes: Required<MemoryPart["changes"]> }>("POST", `/tfm/memory/${id}/review`, body),
  saveTfmPart: (id: number, body: { part: string; items: unknown[]; changes: MemoryPart["changes"] }) =>
    request<void>("PUT", `/tfm/memory/${id}/parts`, body),
  tfmSaved: () => request<SavedAnswer[]>("GET", "/tfm/saved"),
  saveTfmAnswer: (question: string, answer: string) => request<SavedAnswer>("POST", "/tfm/saved", { question, answer }),
  deleteTfmSaved: (id: number) => request<void>("DELETE", `/tfm/saved/${id}`),
  gciTutor: (q: { topic?: string; concept?: string; question: string; history: { role: "user" | "assistant"; text: string }[]; level?: string }) =>
    request<{ answer: string }>("POST", "/gci/tutor", q),
  gciExplain: (topic: string, level: string) =>
    request<{ answer: string }>("POST", "/gci/explain", { topic, level }),
  gciQuiz: (topic: string, level: string, count: number) =>
    request<{ cards: { question: string; answer: string }[] }>("POST", "/gci/quiz", { topic, level, count }),
  gciMarks: () => request<Record<string, number>>("GET", "/gci/marks"),
  setGciMark: (key: string, level: number) => request<Record<string, number>>("PUT", "/gci/marks", { key, level }),
  gciSaved: () => request<SavedAnswer[]>("GET", "/gci/saved"),
  saveGciAnswer: (question: string, answer: string) => request<SavedAnswer>("POST", "/gci/saved", { question, answer }),
  deleteGciSaved: (id: number) => request<void>("DELETE", `/gci/saved/${id}`),
  phrasalTutor: (q: { topic?: string; concept?: string; question: string; history: { role: "user" | "assistant"; text: string }[]; level?: string }) =>
    request<{ answer: string }>("POST", "/phrasal/tutor", q),
  prepositions: () => request<PrepositionsGuide>("GET", "/prepositions/guide"),
  phrasalVerbs: () => request<PhrasalVerb[]>("GET", "/phrasal/verbs"),
  addPhrasalVerb: (verb: string) => request<PhrasalVerb>("POST", "/phrasal/verbs", { verb }),
  removePhrasalVerb: (key: string) => request<void>("DELETE", `/phrasal/verbs/${key}`),
  placePhrasalVerb: (key: string, answer: "no" | "sona" | "si", today: string) => request<PhrasalCard>("PUT", "/phrasal/cards", { key, answer, today }),
  reviewPhrasalVerb: (key: string, right: boolean, today: string) => request<PhrasalCard>("POST", "/phrasal/reviews", { key, right, today }),
  freshPhrasalExamples: (keys: string[]) => request<{ examples: Record<string, PhrasalExample> }>("POST", "/phrasal/quiz", { keys }),
  prepositionsTutor: (q: { topic?: string; concept?: string; question: string; history: { role: "user" | "assistant"; text: string }[] }) =>
    request<{ answer: string }>("POST", "/prepositions/tutor", q),
  englishSaved: (area: string) => request<SavedAnswer[]>("GET", `/${area}/saved`),
  saveEnglish: (area: string, question: string, answer: string) => request<SavedAnswer>("POST", `/${area}/saved`, { question, answer }),
  deleteEnglishSaved: (area: string, id: number) => request<void>("DELETE", `/${area}/saved/${id}`),
  glossary: (section: string) => request<GlossaryTerm[]>("GET", `/glossary/${section}`),
  addGlossaryTerm: (section: string, term: { term: string; meaning?: string; context?: string }) => request<GlossaryTerm>("POST", `/glossary/${section}`, term),
  updateGlossaryTerm: (section: string, term: string, meaning: string) => request<GlossaryTerm>("PUT", `/glossary/${section}`, { term, meaning }),
  removeGlossaryTerm: (section: string, term: string) => request<void>("DELETE", `/glossary/${section}?term=${encodeURIComponent(term)}`),
  highlights: () => request<GciHighlight[]>("GET", "/highlights"),
  addHighlight: (page: string, text: string, part = 0) => request<GciHighlight>("POST", "/highlights", { page, text, part }),
  deleteHighlight: (id: number) => request<void>("DELETE", `/highlights/${id}`),
  awsHighlights: () => request<GciHighlight[]>("GET", "/aws/highlights"),
  addAwsHighlight: (topic: string, part: number, text: string) => request<GciHighlight>("POST", "/aws/highlights", { topic, part, text }),
  deleteAwsHighlight: (id: number) => request<void>("DELETE", `/aws/highlights/${id}`),
  awsTest: (material: string, count: number, avoid: string[]) =>
    request<{ questions: GciTestQuestion[] }>("POST", "/aws/test", { material, count, avoid }),
  awsExam: (domain: string, seed: number, avoid: string[]) =>
    request<{ questions: AwsExamQuestion[] }>("POST", "/aws/exam", { domain, count: 1, seed, avoid }),
  awsExamMisses: () => request<AwsExamMiss[]>("GET", "/aws/exam/misses"),
  addAwsExamMiss: (domain: string, question: GciTestQuestion) =>
    request<AwsExamMiss>("POST", "/aws/exam/misses", {
      domain,
      question: { question: question.question, options: question.options, correct: question.correct, explanations: question.explanations, topic: question.topic },
    }),
  deleteAwsExamMiss: (id: number) => request<void>("DELETE", `/aws/exam/misses/${id}`),
  gciHighlights: () => request<GciHighlight[]>("GET", "/gci/highlights"),
  addGciHighlight: (topic: string, part: number, text: string) => request<GciHighlight>("POST", "/gci/highlights", { topic, part, text }),
  deleteGciHighlight: (id: number) => request<void>("DELETE", `/gci/highlights/${id}`),
  gciTest: (material: string, count: number, avoid: string[]) =>
    request<{ questions: GciTestQuestion[] }>("POST", "/gci/test", { material, count, avoid }),
  mfaKey: (code: string) => request<{ secret: string; uri: string }>("POST", "/auth/mfa/key", { code }),
  randomVerse: (exclude?: number) =>
    request<Verse | null>("GET", `/verses/random${exclude ? `?exclude=${exclude}` : ""}`),
  tutorModels: () => request<{ current: string; answering: string; models: TutorModel[] }>("GET", "/study/models"),
  showStudySpending: (enabled: boolean) => request<void>("PUT", "/study/spending/shown", { enabled }),
  studySpending: () => request<StudySpending>("GET", "/study/spending"),
  awsCosts: () => request<AwsCosts>("GET", "/costs"),
  refreshAwsCosts: () => request<AwsCosts>("POST", "/costs/refresh"),
  setTutorModel: (model: string) => request<{ current: string }>("PUT", "/study/model", { model }),
  verseSettings: () => request<VerseSettings>("GET", "/verses/settings"),
  setVerseSettings: (s: VerseSettings) => request<VerseSettings>("PUT", "/verses/settings", s),
  verses: () => request<Verse[]>("GET", "/verses"),
  createVerse: (text: string) => request<Verse>("POST", "/verses", { text }),
  updateVerse: (id: number, text: string) => request<Verse>("PUT", `/verses/${id}`, { text }),
  deleteVerse: (id: number) => request<void>("DELETE", `/verses/${id}`),
  logout: () => request<void>("POST", "/auth/logout"),
  me: () => request<User>("GET", "/auth/me"),
  calendarLink: (token: string) => request<User>("POST", "/auth/calendar-link", { token }),
  userCalendarLink: (id: number) => request<{ path: string }>("GET", `/users/${id}/calendar-link`),
  updateProfile: (profile: Profile) => request<User>("PUT", "/auth/profile", profile),
  changePassword: (actual: string, nova: string) =>
    request<void>("POST", "/auth/password", { actual, nova }),
  cyranoOutline: () => request<CyranoOutline>("GET", "/cyrano/outline"),
  cyranoVideo: () => request<{ available: boolean; url: string | null }>("GET", "/cyrano/video"),
  cyranoText: () => request<CyranoLine[]>("GET", "/cyrano/text"),
  cyranoScene: (act: number, scene: number) => request<CyranoLine[]>("GET", `/cyrano/scenes/${act}/${scene}`),
  cyranoSearch: (q: string, speaker: string) =>
    request<{ results: CyranoLine[]; truncated: boolean }>(
      "GET", `/cyrano/search?q=${encodeURIComponent(q)}&speaker=${encodeURIComponent(speaker)}`,
    ),
  cyranoEdit: (id: number, line: { speaker: string | null; kind: CyranoKind; text: string; stamp: string | null }) =>
    request<CyranoLine>("PUT", `/cyrano/lines/${id}`, line),
  cyranoInsert: (afterId: number, line: { speaker: string | null; kind: CyranoKind; text: string; stamp: string | null }) =>
    request<CyranoLine>("POST", `/cyrano/lines/${afterId}/insert`, line),
  cyranoReviewed: (id: number, reviewed: boolean) =>
    request<CyranoLine>("PUT", `/cyrano/lines/${id}/reviewed`, { reviewed }),
  cyranoDelete: (id: number) => request<{ ok: boolean }>("DELETE", `/cyrano/lines/${id}`),
  cyranoHistory: (id: number) => request<CyranoRevision[]>("GET", `/cyrano/lines/${id}/history`),
  cyranoRestore: (id: number, revisionId: number) =>
    request<CyranoLine>("POST", `/cyrano/lines/${id}/restore`, { revision_id: revisionId }),
  menu: () => request<MenuItem[]>("GET", "/menu"),
  users: () => request<User[]>("GET", "/users"),
  createUser: (u: Profile & { username: string; password: string; role: Role }) => request<User>("POST", "/users", u),
  updateUser: (id: number, u: Profile & { username: string; role: Role }) => request<User>("PUT", `/users/${id}`, u),
  userAccess: (id: number) => request<Access>("GET", `/users/${id}/access`),
  setUserAccess: (id: number, a: Access) => request<Access>("PUT", `/users/${id}/access`, a),
  contents: () => request<Content[]>("GET", "/contents"),
  setAgentEnabled: (id: number, enabled: boolean) => request<Agent>("PUT", `/hub/agents/${id}/enabled`, { enabled }),
  sites: () => request<Site[]>("GET", "/hub/sites"),
  createSite: (s: Omit<Site, "id">) => request<Site>("POST", "/hub/sites", s),
  updateSite: (id: number, s: Partial<Omit<Site, "id">>) => request<Site>("PATCH", `/hub/sites/${id}`, s),
  deleteSite: (id: number) => request<void>("DELETE", `/hub/sites/${id}`),
  agents: () => request<Agent[]>("GET", "/hub/agents"),
  createAgent: (a: Omit<Agent, "id">) => request<Agent>("POST", "/hub/agents", a),
  updateAgent: (id: number, a: Partial<Omit<Agent, "id">>) => request<Agent>("PATCH", `/hub/agents/${id}`, a),
  deleteAgent: (id: number) => request<void>("DELETE", `/hub/agents/${id}`),
};
