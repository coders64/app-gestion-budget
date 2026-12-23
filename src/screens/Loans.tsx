import { useState } from 'react';
import { dateShort } from '../domain/dates';
import { loansByPerson, loansTotal, type PersonLoans } from '../domain/loans';
import { eur, numToInput, parseAmount } from '../domain/money';
import { other, type LoanRec, type MemberKey } from '../domain/types';
import { newId } from '../data/ids';
import { useStore } from '../data/store';
import { IconCheck, IconDown, IconPlus } from '../ui/icons';
import { Seg, Sheet, toast } from '../ui/kit';
import { RefreshButton, SyncLine } from './Budget';

/** L'argent prêté à d'autres personnes, et ce qu'elles ont rendu. Rien de tout ça ne compte dans le budget. */
export function Loans(props: {
  viewing: MemberKey;
  setViewing: (m: MemberKey) => void;
  today: string;
  onLend: (person: string) => void;
  onEdit: (l: LoanRec) => void;
}) {
  const store = useStore();
  const s = store.snapshot();
  const me = store.config!.me;
  const who = props.viewing;
  const ro = who !== me;
  const { today } = props;
  const list = loansByPerson(s, who);
  const active = list.filter((p) => p.due > 0.004);
  const done = list.filter((p) => p.due <= 0.004);
  const [open, setOpen] = useState<string | null>(null);
  const [back, setBack] = useState<PersonLoans | null>(null);
  const [amt, setAmt] = useState('');
  const [date, setDate] = useState(today);
  const [err, setErr] = useState('');
  const [toDelete, setToDelete] = useState<LoanRec | null>(null);

  function openBack(p: PersonLoans) {
    setAmt(numToInput(p.due));
    setDate(today);
    setErr('');
    setBack(p);
  }

  function saveBack() {
    if (!back) return;
    const a = parseAmount(amt);
    if (a === null) return setErr('Entre un montant, par exemple 20.');
    if (a > back.due + 0.004) return setErr(`C'est plus que ce qui reste à rendre (${eur(back.due)}).`);
    store.put<LoanRec>({ id: newId('pret'), type: 'loan', owner: me, person: back.name, amount: a, label: '', date: date || today, back: true, createdAt: Date.now() });
    toast(back.due - a < 0.005 ? `${back.name} a tout rendu` : `${eur(a)} rendus par ${back.name}`);
    setBack(null);
  }

  const person = (p: PersonLoans) => {
    const isOpen = open === p.key;
    const settled = p.due <= 0.004;
    return (
      <div className={'envie' + (isOpen ? ' is-open' : '')} key={p.key}>
        <button type="button" className="li" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.key)}>
          <span className="li-main">
            <span className="li-title">{p.name}</span>
            <span className="li-sub">
              {settled ? `${eur(p.lent)} prêtés, tout est rendu` : p.back > 0 ? `${eur(p.back)} rendus sur ${eur(p.lent)}` : `Depuis le ${dateShort(p.entries[p.entries.length - 1].date, today)}`}
            </span>
          </span>
          <span className="li-amt">{settled ? <IconCheck /> : eur(p.due)}</span>
          <span className="chev"><IconDown /></span>
        </button>
        {isOpen && (
          <div className="envie-actions">
            <div className="loan-log">
              {p.entries.map((l) => {
                const inner = (
                  <>
                    <span className="li-main">
                      <span>{l.back ? 'Remboursement' : l.label || 'Prêt'}</span>
                      <span className="li-sub">{dateShort(l.date, today)}</span>
                    </span>
                    <span className="li-amt">{l.back ? '−' : ''}{eur(l.amount)}</span>
                  </>
                );
                return ro ? <div className="li" key={l.id}>{inner}</div> : (
                  <button type="button" className="li" key={l.id} onClick={() => (l.back ? setToDelete(l) : props.onEdit(l))}>{inner}</button>
                );
              })}
            </div>
            {!ro && !settled && <button className="btn sm primary block" type="button" onClick={() => openBack(p)}><IconCheck />Noter un remboursement</button>}
            {!ro && <button className="btn sm block" type="button" onClick={() => props.onLend(p.name)}><IconPlus />Nouveau prêt à {p.name}</button>}
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="screen">
      <header className="head">
        <h1 className="title-hand"><span className="hl">Prêts</span></h1>
        <div className="head-actions"><RefreshButton store={store} /></div>
      </header>
      <Seg<MemberKey> items={[[me, 'Toi'], [other(me), s.members[other(me)].name]]} value={who} onChange={(m) => { setOpen(null); props.setViewing(m); }} label="Prêts de" />
      <SyncLine store={store} />
      {ro && <p className="pill-note">Prêts de {s.members[who].name} · lecture seule</p>}

      {list.length === 0 ? (
        <section className="card">
          <h2>Aucun prêt</h2>
          {!ro && <p className="muted">Touche + pour noter l'argent que tu as prêté ou avancé à quelqu'un. Entre vous deux, utilise plutôt l'onglet Commun.</p>}
        </section>
      ) : (
        <section className="card" aria-label="Total à récupérer">
          <span className="label">À récupérer</span>
          <span className="big-num">{eur(loansTotal(active))}</span>
          <span className="muted sm">{active.length ? `Auprès de ${active.length} personne${active.length > 1 ? 's' : ''}. ` : 'Tout est rendu. '}Ça ne compte pas dans le budget.</span>
        </section>
      )}
      {active.length > 0 && (
        <section className="card" aria-label="En cours"><h2>En cours</h2><div className="list">{active.map(person)}</div></section>
      )}
      {done.length > 0 && (
        <section className="card" aria-label="Remboursés"><h2>Remboursés</h2><div className="list">{done.map(person)}</div></section>
      )}

      {back && (
        <Sheet title="Remboursement" onClose={() => setBack(null)} actions={<button className="btn block primary" type="button" onClick={saveBack}><IconCheck />Noter le remboursement</button>}>
          <div className="field">
            <label className="flabel" htmlFor="l-back">{back.name} t'a rendu combien ?</label>
            <input id="l-back" className="input" inputMode="decimal" autoComplete="off" value={amt} onChange={(e) => { setAmt(e.target.value); setErr(''); }} />
            <span className="muted sm">Sur {eur(back.due)} encore à rendre.</span>
          </div>
          <div className="field">
            <label className="flabel" htmlFor="l-back-date">Date</label>
            <input id="l-back-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {err && <p className="form-error" role="alert">{err}</p>}
        </Sheet>
      )}
      {toDelete && (
        <Sheet
          title="Supprimer ce remboursement ?"
          onClose={() => setToDelete(null)}
          actions={<button className="btn block danger" type="button" onClick={() => { store.remove(toDelete.id); setToDelete(null); toast('Remboursement supprimé'); }}>Supprimer</button>}
        >
          <p className="muted">{toDelete.person} · {eur(toDelete.amount)}. Le montant reviendra dans ce qui reste à rendre.</p>
        </Sheet>
      )}
    </main>
  );
}
