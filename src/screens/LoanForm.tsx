import { useState } from 'react';
import { loansByPerson, personKey } from '../domain/loans';
import { eur, evalExpr, hasOp, numToInput, parseAmount } from '../domain/money';
import type { LoanRec } from '../domain/types';
import { newId } from '../data/ids';
import { useStore } from '../data/store';
import { Sheet, SubHead, toast } from '../ui/kit';

/** Ajouter ou modifier de l'argent prêté à quelqu'un. */
export function LoanForm(props: { existing?: LoanRec; person?: string; today: string; onDone: (saved?: boolean) => void }) {
  const store = useStore();
  const me = store.config!.me;
  const ex = props.existing;
  const known = loansByPerson(store.snapshot(), me);
  const [person, setPerson] = useState(ex?.person ?? props.person ?? '');
  const [amount, setAmount] = useState(ex ? numToInput(ex.amount) : '');
  const [label, setLabel] = useState(ex?.label ?? '');
  const [date, setDate] = useState(ex?.date ?? props.today);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const v = evalExpr(amount);

  function save() {
    const name = person.trim().replace(/\s+/g, ' ');
    if (!name) return setError('Écris le prénom de la personne.');
    const a = parseAmount(amount);
    if (a === null) return setError('Entre un montant, par exemple 20.');
    if (!date) return setError('Choisis une date.');
    // Même personne écrite autrement : on garde le nom déjà utilisé.
    const same = ex ? undefined : known.find((p) => p.key === personKey(name));
    store.put<LoanRec>({
      id: ex?.id ?? newId('pret'), type: 'loan', owner: me, person: same?.name ?? name, amount: a, label: label.trim(), date, createdAt: ex?.createdAt ?? Date.now()
    });
    toast(ex ? 'Prêt modifié' : `Prêt noté : ${eur(a)} à ${same?.name ?? name}`);
    props.onDone(true);
  }

  return (
    <>
      <SubHead title={ex ? 'Modifier le prêt' : 'Nouveau prêt'} onBack={() => props.onDone()} />
      <main className="screen sub" style={{ paddingTop: 8 }}>
        <div className="field">
          <label className="flabel" htmlFor="l-person">Prêté à</label>
          <input id="l-person" className="input" placeholder="Prénom" autoComplete="off" value={person} onChange={(e) => { setPerson(e.target.value); setError(''); }} />
          {!ex && known.length > 0 && (
            <div className="chips" role="group" aria-label="Personnes déjà notées">
              {known.slice(0, 8).map((p) => (
                <button key={p.key} type="button" className="chip" aria-pressed={personKey(person) === p.key} onClick={() => setPerson(p.name)}>{p.name}</button>
              ))}
            </div>
          )}
        </div>
        <div className="field">
          <label className="flabel" htmlFor="l-amount">Montant</label>
          <input id="l-amount" className="input big" inputMode="decimal" autoComplete="off" placeholder="0,00" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} />
          {hasOp(amount) && Number.isFinite(v) && <span className="calc-out">= {eur(v)}</span>}
        </div>
        <div className="grid2">
          <div className="field">
            <label className="flabel" htmlFor="l-label">Pour quoi</label>
            <input id="l-label" className="input" placeholder="Facultatif" autoComplete="off" value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <div className="field">
            <label className="flabel" htmlFor="l-date">Date</label>
            <input id="l-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn primary block" type="button" onClick={save}>{ex ? 'Enregistrer' : 'Ajouter le prêt'}</button>
        {ex && <button className="link-btn" type="button" onClick={() => setConfirm(true)}>Supprimer ce prêt</button>}
      </main>
      {confirm && ex && (
        <Sheet title="Supprimer ce prêt ?" onClose={() => setConfirm(false)} actions={<button className="btn block danger" type="button" onClick={() => { store.remove(ex.id); toast('Prêt supprimé'); props.onDone(); }}>Supprimer</button>}>
          <p className="muted">Pour une erreur de saisie. Si {ex.person} t'a remboursée, note plutôt un remboursement.</p>
        </Sheet>
      )}
    </>
  );
}
