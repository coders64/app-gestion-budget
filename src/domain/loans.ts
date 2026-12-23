import { r2 } from './money';
import type { LoanRec, MemberKey, Snapshot } from './types';

/** « Marie », « marie » et « MARIE  » sont la même personne. */
export const personKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');

export interface PersonLoans {
  key: string;
  name: string;
  /** Tout ce qui a été prêté, et tout ce qui a été rendu. */
  lent: number;
  back: number;
  /** Ce qui reste à rendre. */
  due: number;
  /** Prêts et remboursements, les plus récents d'abord. */
  entries: LoanRec[];
}

/** Les prêts d'une membre, par personne : d'abord celles qui doivent le plus, puis celles qui ont tout rendu. */
export function loansByPerson(s: Snapshot, member: MemberKey): PersonLoans[] {
  const groups = new Map<string, LoanRec[]>();
  for (const l of s.loans) {
    if (l.owner !== member) continue;
    const k = personKey(l.person);
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  const out = [...groups.entries()].map(([key, list]) => {
    const entries = [...list].sort((x, y) => (x.date === y.date ? y.createdAt - x.createdAt : x.date < y.date ? 1 : -1));
    const sum = (back: boolean) => r2(list.filter((l) => !!l.back === back).reduce((t, l) => t + l.amount, 0));
    const lent = sum(false);
    const back = sum(true);
    return { key, name: entries[0].person, lent, back, due: r2(lent - back), entries };
  });
  return out.sort((x, y) => y.due - x.due || x.name.localeCompare(y.name, 'fr'));
}

export const loansTotal = (list: PersonLoans[]) => r2(list.reduce((t, p) => t + Math.max(0, p.due), 0));
