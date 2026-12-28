import { useEffect, useState } from "react";
import { api, type AwsCosts } from "../api";
import { CostChart } from "../components/CostChart";
import { ErrorMessage } from "../components/ErrorMessage";
import { ALL, NO_PROJECT, bill, byService, dollars, euros, monthName, months, serviceName, sum } from "../costs";

const when = (iso: string) => new Date(iso).toLocaleString("ca-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** El que cobra AWS cada mes: total, per projecte i cada concepte. Són els imports de Cost Explorer. */
export function CostsPage() {
  const [costs, setCosts] = useState<AwsCosts | null>(null);
  const [month, setMonth] = useState("");
  const [project, setProject] = useState(ALL);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  function load(read: () => Promise<AwsCosts>) {
    setBusy(true);
    setError("");
    read()
      .then((c) => { setCosts(c); setMonth((m) => m || (months(c).at(-1) ?? "")); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  }
  useEffect(() => load(api.awsCosts), []);

  return (
    <section className="costs">
      <h2>Costos d'AWS</h2>
      <p className="lead">El que cobra Amazon Web Services per tots els projectes, llegit del teu compte d'AWS.</p>
      <ErrorMessage message={error} />
      {!costs && busy && <p className="status" role="status">Llegint els costos d'AWS…</p>}
      {costs && month && <Month costs={costs} month={month} setMonth={setMonth} project={project} setProject={setProject} />}
      {costs && (
        <footer className="cost-foot">
          <p className="muted small">
            {costs.fresh ? `Llegit d'AWS el ${when(costs.fetched_at)}.` : `AWS no ha respost. Aquests són els costos del ${when(costs.fetched_at)}.`}{" "}
            AWS els posa al dia un cop al dia i aquí es tornen a llegir sols passades 24 hores, en obrir la pàgina. Cada lectura costa uns 5 cèntims de dòlar.
          </p>
          <button type="button" className="ghost" disabled={busy} onClick={() => load(api.refreshAwsCosts)}>{busy ? "Llegint…" : "Actualitza ara (0,05 $)"}</button>
        </footer>
      )}
    </section>
  );
}

interface MonthProps { costs: AwsCosts; month: string; setMonth: (m: string) => void; project: string; setProject: (p: string) => void }

function Month({ costs, month, setMonth, project, setProject }: MonthProps) {
  const all = months(costs);
  const names = [...costs.projects, { key: NO_PROJECT, name: "Sense projecte" }];
  const now = costs.lines.filter((x) => x.month === month);
  const { used, credits, tax, toPay } = bill(costs, month);
  const shown = project === ALL ? now : now.filter((x) => x.project === project);
  const total = sum(shown);
  const services = byService(shown, names.map((p) => p.key));
  const dearest = services[0]?.dollars ?? 1;
  const index = all.indexOf(month);
  const columns = all.map((m) => {
    const parts = names
      .filter((p) => project === ALL || p.key === project)
      .map((p) => ({ ...p, dollars: sum(costs.lines.filter((x) => x.month === m && x.project === p.key)) }))
      .filter((p) => p.dollars > 0);
    return { month: m, parts, total: sum(parts) };
  });
  const title = names.find((p) => p.key === project)?.name ?? "Tots els projectes";

  return (
    <>
      <div className="cost-month">
        <button type="button" className="icon-btn" aria-label="Mes anterior" disabled={index <= 0} onClick={() => setMonth(all[index - 1] ?? month)}>‹</button>
        <h3 aria-live="polite">{monthName(month)}</h3>
        <button type="button" className="icon-btn" aria-label="Mes següent" disabled={index >= all.length - 1} onClick={() => setMonth(all[index + 1] ?? month)}>›</button>
        {index === all.length - 1 && <span className="muted">Mes en curs, encara pot pujar</span>}
      </div>

      <dl className="cost-bill">
        <div className="main"><dt>A pagar a AWS</dt><dd>{dollars(toPay)}<small>{euros(toPay, costs.dollars_per_euro)}</small></dd></div>
        <div><dt>Consum</dt><dd>{dollars(used)}<small>{euros(used, costs.dollars_per_euro)}</small></dd></div>
        <div><dt>Crèdits i descomptes</dt><dd>{dollars(credits)}</dd></div>
        <div><dt>Impostos</dt><dd>{dollars(tax)}</dd></div>
      </dl>

      <h3>Consum per projecte</h3>
      <div className="cost-projects" role="radiogroup" aria-label="Projecte">
        {[{ key: ALL, name: "Tots" }, ...names].map((p) => {
          const amount = p.key === ALL ? sum(now) : sum(now.filter((x) => x.project === p.key));
          return (
            <button key={p.key} type="button" role="radio" aria-checked={project === p.key} className={project === p.key ? "on" : ""} onClick={() => setProject(p.key)}>
              <span>{p.key !== ALL && <i className={`cost-dot p-${p.key || "cap"}`} aria-hidden="true" />}{p.name}</span>
              <strong>{dollars(amount)}</strong>
            </button>
          );
        })}
      </div>
      {project === NO_PROJECT && <p className="muted">AWS no diu de quin projecte és aquest consum: ve de recursos sense l'etiqueta «Project» o d'abans que AWS la tingués en compte.</p>}

      {project !== NO_PROJECT && index === all.length - 1 && <p className="muted">AWS va amb un dia de retard, aproximadament: el consum d'avui encara no hi és.</p>}
      {(project === ALL || project === "acalpere") && <p className="muted">L'assistent d'estudi ensenya un import més alt perquè compta al moment, en euros i amb l'IVA.</p>}

      <CostChart columns={columns} selected={month} onSelect={setMonth} />

      <h3>{title}: cada concepte</h3>
      {services.length === 0 && <p className="muted">Cap consum aquest mes.</p>}
      <div className="cost-services">
        {services.map((s) => {
          const { name, about } = serviceName(s.service);
          return (
            <details key={s.service}>
              <summary>
                <span className="cost-name"><strong>{name}</strong>{about && <span>{about}</span>}</span>
                <span className="cost-bar" aria-hidden="true">
                  {s.projects.map((p) => <i key={p.key} className={`p-${p.key || "cap"}`} style={{ width: `${(p.dollars / dearest) * 100}%` }} />)}
                </span>
                <span className="cost-amount">{dollars(s.dollars)}</span>
              </summary>
              <ul>
                {s.parts.map((p) => <li key={p.name}><span>{p.name}</span><span>{dollars(p.dollars)}</span></li>)}
              </ul>
              {project === ALL && (
                <ul className="cost-owners">
                  {s.projects.map((p) => <li key={p.key}><span><i className={`cost-dot p-${p.key || "cap"}`} aria-hidden="true" />{names.find((n) => n.key === p.key)?.name}</span><span>{dollars(p.dollars)}</span></li>)}
                </ul>
              )}
              {s.deduced && <p className="muted">AWS no diu de quin projecte és: està deduït de qui fa servir aquest servei.</p>}
            </details>
          );
        })}
      </div>
      {services.length > 0 && <p className="cost-total"><span>Consum total</span><strong>{dollars(total)}</strong></p>}
      <p className="muted small">El consum és sense impostos ni crèdits, en dòlars com a la consola d'AWS. Els euros són orientatius, al canvi d'avui del Banc Central Europeu.</p>
    </>
  );
}
