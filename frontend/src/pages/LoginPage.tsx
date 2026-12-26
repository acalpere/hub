import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { Navigate, useSearchParams } from "react-router";
import { api, type LoginStep } from "../api";
import { PasswordInput } from "../components/PasswordInput";
import { ErrorMessage } from "../components/ErrorMessage";
import { LogoSpinner } from "../components/LoadingSpinner";
import { validate } from "../forms";
import { useAuth } from "../auth";
import { getPasskey, isTouchDevice, passkeysSupported, rememberPasskey } from "../passkeys";

// Només es redirigeix a camins interns (evita redireccions obertes a altres webs).
// Després d'entrar es torna a la pàgina que es volia, però mai a Gestió (Seguretat, Usuaris…): s'entra pel Hub.
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next === "/gestio" || next.startsWith("/gestio/") || next === "/seguretat" ? "/" : next;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : "Error inesperat.";
}

export function LoginPage() {
  const { user, expired, login, completeLogin } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [manual, setManual] = useState(false);
  const [step, setStep] = useState<LoginStep | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const next = safeNext(params.get("next"));
  const passkeys = passkeysSupported();
  const mobile = isTouchDevice();

  useEffect(() => {
    if (step !== "mfa_setup") return;
    api.mfaSetup()
      .then(async (s) => setSetup({ secret: s.secret, qr: await QRCode.toDataURL(s.uri, { margin: 1, width: 192 }) }))
      .catch((e) => setError(message(e)));
  }, [step]);

  // Al mòbil es demana la petjada d'entrada, sense tocar res.
  useEffect(() => {
    if ((!user || expired) && step === null && mobile && passkeys) passkeyLogin(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (user && !expired) return <Navigate to={next} replace />;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  function submitPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const problem = validate(e.currentTarget);
    if (problem) return setError(problem);
    const form = new FormData(e.currentTarget);
    void run(async () => setStep(await login(String(form.get("usuari")), String(form.get("clau")))));
  }

  function submitCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const problem = validate(e.currentTarget);
    if (problem) return setError(problem);
    const code = String(new FormData(e.currentTarget).get("code"));
    void run(async () => completeLogin(await (step === "mfa_setup" ? api.mfaEnable(code) : api.mfa(code))));
  }

  // «auto»: es demana sol en entrar; si es cancel·la o falla, queda el formulari d'usuari i clau.
  function passkeyLogin(auto = false) {
    void run(async () => {
      try {
        completeLogin(await api.passkeyLogin(await getPasskey(await api.passkeyLoginOptions())));
        rememberPasskey();
      } catch (err) {
        if (auto) {
          setManual(true);
          if (err instanceof DOMException && err.name === "NotAllowedError") return;
        }
        if (err instanceof DOMException) {
          throw new Error(
            err.name === "NotAllowedError"
              ? "Cancel·lat, o aquest dispositiu encara no té cap clau d'accés registrada. " +
                "Entra amb usuari, clau i codi, i registra-la a Seguretat."
              : `No s'ha pogut usar la clau d'accés (${err.name}: ${err.message})`,
          );
        }
        throw err;
      }
    });
  }

  const passwordForm = (
    <form className="stack login-credentials" noValidate onSubmit={submitPassword}>
      <label>
        Usuari
        <input name="usuari" autoComplete="username webauthn" required />
      </label>
      <label>
        Clau
        <PasswordInput name="clau" autoComplete="current-password" required />
      </label>
      <button type="submit" disabled={busy}>Entrar</button>
      <button type="button" className="link forgot" aria-expanded={forgot} onClick={() => setForgot((f) => !f)}>
        Has oblidat la clau?
      </button>
      {forgot && (
        <p className="muted small hint" role="note">
          Per seguretat la clau no es pot recuperar des d'aquí. Demana a l'administrador que te la restableixi
          i, un cop dins, canvia-la a <strong>El meu perfil</strong>.
        </p>
      )}
    </form>
  );

  // Al mòbil, el dibuix és el botó: tocar-lo torna a demanar la petjada.
  const touchLogo = step === null && mobile && passkeys;
  // El logo animat: la lluna fa fases i la llum li il·lumina la cara.
  const logo = <LogoSpinner big label="Cyrano, logotip d'acalpere" />;

  return (
    <div className="login">
      <span className="login-scene login-balc" aria-hidden="true"><img src="/balcony-bg.svg" alt="" /></span>
      <span className="login-scene login-counter" aria-hidden="true"><img src="/counter-bg.svg" alt="" /></span>
      <span className="login-scene login-foil" aria-hidden="true"><img src="/foil-bg.svg" alt="" /></span>
      <span className="login-scene login-hat" aria-hidden="true"><img src="/hat-plume-bg.svg" alt="" /></span>
      <LoginStage />
      <span className="login-stars" aria-hidden="true" />
      <div className={`card${step === "mfa_required" || step === "mfa_setup" ? " mfa" : ""}`}>
        <div className="login-brand">
          {touchLogo ? (
            <button type="button" className="login-logo-btn" disabled={busy} onClick={() => passkeyLogin()}
              aria-label="Entrar amb la petjada" title="Entrar amb la petjada">
              {logo}
            </button>
          ) : logo}
        </div>

        {expired && <p className="login-expired" role="status">La sessió ha caducat. Entra i continuaràs on eres.</p>}

        {step === null && (
          mobile && passkeys && !manual
            ? <button type="button" className="link alt" onClick={() => setManual(true)}>Usar usuari i clau</button>
            : passwordForm
        )}

        {step === "mfa_setup" && (
          <form className="stack" noValidate onSubmit={submitCode}>
            <p className="muted">
              Cal un segon factor. Escaneja el QR amb una aplicació d'autenticació (Google Authenticator, Aegis, 2FAS…)
              i escriu el codi de 6 xifres.
            </p>
            {setup && (
              <>
                <img className="qr" src={setup.qr} alt="Codi QR del segon factor" width={192} height={192} />
                <p className="muted small">O introdueix aquesta clau: <code>{setup.secret}</code></p>
              </>
            )}
            <div className="code-row">
              <CodeField />
              <button type="submit" disabled={busy || !setup}>Activar i entrar</button>
            </div>
          </form>
        )}

        {step === "mfa_required" && (
          <form className="stack" noValidate onSubmit={submitCode}>
            <div className="code-row">
              <CodeField />
              <button type="submit" disabled={busy}>Entrar</button>
            </div>
          </form>
        )}

        <div className="err-slot">
          <ErrorMessage message={error} />
        </div>
      </div>
    </div>
  );
}

// La mateixa tarima de taulons del menú, més discreta perquè es fongui amb el fons de l'entrada.
function LoginStage() {
  return (
    <svg className="login-stage" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="login-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b120a" />
          <stop offset="0.5" stopColor="#6e4a28" />
          <stop offset="1" stopColor="#b98550" />
        </linearGradient>
        <radialGradient id="login-floor-light" cx="0.5" cy="0.55" r="0.62">
          <stop offset="0" stopColor="#f6d6a0" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f6d6a0" stopOpacity="0" />
        </radialGradient>
        <clipPath id="login-floor-clip"><polygon points="28,0 172,0 212,48 -12,48" /></clipPath>
      </defs>
      <polygon points="28,0 172,0 212,48 -12,48" fill="url(#login-floor)" />
      <g clipPath="url(#login-floor-clip)">
        {Array.from({ length: 14 }, (_, k) => {
          const y0 = 48 * Math.pow(k / 14, 1.8);
          const y1 = 48 * Math.pow((k + 1) / 14, 1.8);
          return <rect key={k} x="-20" y={y0} width="240" height={y1 - y0} fill={k % 2 ? "#ffffff" : "#000000"} fillOpacity={k % 2 ? 0.035 : 0.05} />;
        })}
      </g>
      <g clipPath="url(#login-floor-clip)" stroke="#24150a" strokeOpacity="0.72" strokeWidth="0.3" fill="none">
        {Array.from({ length: 13 }, (_, k) => {
          const y = 48 * Math.pow((k + 1) / 14, 1.8);
          return <line key={k} x1="-20" y1={y} x2="220" y2={y} />;
        })}
      </g>
      <polygon points="28,0 172,0 212,48 -12,48" fill="url(#login-floor-light)" />
    </svg>
  );
}

// Sis xifres, amb un espai al mig (123 456): el camp és només tan ample com cal.
function CodeField() {
  const [code, setCode] = useState("");
  return (
    <label className="code-field">
      MFA
      <input
        name="code"
        value={code}
        onChange={(e) => {
          const d = e.target.value.replace(/\D/g, "").slice(0, 6);
          setCode(d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d);
        }}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{3} ?[0-9]{3}"
        maxLength={7}
        placeholder="000 000"
        required
        autoFocus
      />
    </label>
  );
}
