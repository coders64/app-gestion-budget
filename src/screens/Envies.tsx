import { useState } from 'react';
import { findCategory, monthSummary } from '../domain/budget';
import { dateShort, monthName } from '../domain/dates';
import { envisaged, type EnvItem } from '../domain/forecast';
import { eur, eurShort } from '../domain/money';
import { FREQ } from '../domain/subs';
import { other, type ExpenseRec, type MemberKey, type SubscriptionRec } from '../domain/types';
import { useStore } from '../data/store';
import { IconCheck, IconDown, IconX } from '../ui/icons';
import { Seg, toast } from '../ui/kit';
import { RefreshButton, SyncLine } from './Budget';

const cap = (t: string) => t.replace(/^./, (c) => c.toUpperCase());

/** Tout ce qu'une membre envisage, sans que ça compte dans ses vrais chiffres. */
export function Envies(props: {
  viewing: MemberKey;
  setViewing: (m: MemberKey) => void;
  today: string;
  onEdit: (e: ExpenseRec) => void;
  onSim: (sub: SubscriptionRec) => void;
}) {
  const store = useStore();
  const s = store.snapshot();
  const me = store.config!.me;
  const who = props.viewing;
  const ro = who !== me;
  const { today } = props;
  const cur = today.slice(0, 7);
  const env = envisaged(s, who, today);
  const { reste, plafond } = monthSummary(s, who, cur);
  const [open, setOpen] = useState<string | null>(null);
  const ton = ro ? 'son' : 'ton';

  const isPast = (x: EnvItem) => x.kind === 'achat' && x.when === 'passe';
  const past = env.items.filter(isPast);
  const achats = env.items.filter((x) => x.kind === 'achat' && !isPast(x));
  const abos = env.items.filter((x) => x.kind === 'abo');

  function drop(id: string) {
    store.remove(id);
    toast('Retiré de tes envies');
  }
  function buy(e: ExpenseRec) {
    const { envisage: _drop, ...rest } = e;
    store.put<ExpenseRec>({ ...rest, id: e.id, date: e.date <= today ? e.date : today, createdAt: Date.now() });
    toast(`${e.label || 'Achat'} ajouté à tes dépenses`);
  }
  function take(sub: SubscriptionRec) {
    const { envisage: _drop, ...rest } = sub;
    store.put<SubscriptionRec>({ ...rest, id: sub.id, createdAt: Date.now() });
    store.materialize(today);
    toast(`${sub.name} ajouté à tes abonnements`);
  }

  function row(x: EnvItem) {
    const isOpen = open === x.item.id;
    const commun = x.item.owner === 'commun';
    const badge = commun && <span className="badge soft">Commun</span>;
    let head;
    let actions;
    if (x.kind === 'achat') {
      const e = x.item;
      const c = findCategory(s, e.cat, e.owner);
      head = (
        <>
          <span className="li-main">
            <span className="li-title">{e.label || c.name}</span>
            <span className="li-sub">{c.name} · {x.when === 'passe' ? 'prévu le' : 'pour le'} {dateShort(e.date, today)}{badge}</span>
          </span>
          <span className="li-amt">{eur(e.amount)}{commun && <span className="sm muted">{ro ? 'sa' : 'ta'} part {eur(x.share)}</span>}</span>
        </>
      );
      actions = (
        <>
          <button className="btn sm primary block" type="button" onClick={() => buy(e)}><IconCheck />{x.when === 'passe' ? "Oui, je l'ai acheté" : "Je l'achète"}</button>
          <div className="grid2">
            <button className="btn sm" type="button" onClick={() => props.onEdit(e)}>Modifier</button>
            <button className="btn sm" type="button" onClick={() => drop(e.id)}><IconX />Retirer</button>
          </div>
        </>
      );
    } else {
      const sub = x.item;
      head = (
        <>
          <span className="li-main">
            <span className="li-title">{sub.name}</span>
            <span className="li-sub">
              {sub.essai && sub.anchor > today ? `Gratuit jusqu'au ${dateShort(sub.anchor, today)}` : `À partir du ${dateShort(sub.anchor, today)}`}
              {badge}
            </span>
          </span>
          <span className="li-amt"><span>{eur(sub.amount)}<span className="per">{FREQ[sub.freq].per}</span></span>{commun && <span className="sm muted">{ro ? 'sa' : 'ta'} part {eur(x.share)}</span>}</span>
        </>
      );
      actions = (
        <>
          <button className="btn sm primary block" type="button" onClick={() => take(sub)}><IconCheck />Je le prends</button>
          <div className="grid2">
            <button className="btn sm" type="button" onClick={() => props.onSim(sub)}>Voir l'impact</button>
            <button className="btn sm" type="button" onClick={() => drop(sub.id)}><IconX />Retirer</button>
          </div>
        </>
      );
    }
    if (ro) return <div className="li" key={x.item.id}>{head}</div>;
    return (
      <div className={'envie' + (isOpen ? ' is-open' : '')} key={x.item.id}>
        <button type="button" className="li" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.item.id)}>
          {head}
          <span className="chev"><IconDown /></span>
        </button>
        {isOpen && <div className="envie-actions">{actions}</div>}
      </div>
    );
  }

  return (
    <main className="screen">
      <header className="head">
        <h1 className="title-hand"><span className="hl">Envies</span></h1>
        <div className="head-actions"><RefreshButton store={store} /></div>
      </header>
      <Seg<MemberKey> items={[[me, 'Toi'], [other(me), s.members[other(me)].name]]} value={who} onChange={(m) => { setOpen(null); props.setViewing(m); }} label="Envies de" />
      <SyncLine store={store} />
      {ro && <p className="pill-note">Envies de {s.members[who].name} · lecture seule</p>}

      {env.items.length === 0 ? (
        <section className="dash-card">
          <h2>{ro ? "Pas d'envie pour l'instant" : 'Une envie ?'}</h2>
          {!ro && <p className="muted">Touche + pour noter un achat ou un abonnement qui te tente. Tu verras ce qu'il changerait dans ton budget, sans qu'il soit compté.</p>}
        </section>
      ) : (
        <section className="dash-card" aria-label="Total des envies">
          <span className="label">Total, pas encore compté</span>
          {(env.achats > 0 || !abos.length) && <span className="big-num">{eur(env.achats)}</span>}
          {env.monthly > 0 && (
            <span className={env.achats > 0 ? '' : 'big-num'}>{env.achats > 0 ? 'et ' : ''}{eur(env.monthly)}<span className="per">/mois</span>{env.achats > 0 ? " d'abonnements" : ''}</span>
          )}
          {plafond !== null && env.months.length > 0 && (
            <div className="env-total">
              {env.months.map(({ month, amount }) => {
                const now = month === cur && reste !== null;
                const after = (now ? reste! : plafond) - amount;
                return (
                  <span key={month} className="sm">
                    <b>{cap(monthName(month))}</b> : {now ? `${ton} reste passerait de ${eur(reste!)} à ` : `${eur(amount)} sur ${ton} plafond de ${eurShort(plafond)}, il resterait `}
                    <b className={after < 0 ? 't-over' : ''}>{eur(after)}</b>
                  </span>
                );
              })}
            </div>
          )}
        </section>
      )}

      {past.length > 0 && (
        <section className="card" aria-label="Achats à confirmer">
          <h2>{ro ? 'La date est passée' : "Tu l'as acheté ?"}</h2>
          <div className="list">{past.map(row)}</div>
        </section>
      )}
      {achats.length > 0 && (
        <section className="card" aria-label="Achats">
          <h2>Achats</h2>
          <div className="list">{achats.map(row)}</div>
        </section>
      )}
      {abos.length > 0 && (
        <section className="card" aria-label="Abonnements envisagés">
          <h2>Abonnements</h2>
          <div className="list">{abos.map(row)}</div>
        </section>
      )}
    </main>
  );
}
