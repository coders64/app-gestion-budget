import { describe, expect, it } from 'vitest';
import { monthSummary } from './budget';
import { defaultRecords } from './defaults';
import { loansByPerson, loansTotal } from './loans';
import { snapshotOf } from './testkit';
import type { LoanRec } from './types';

let n = 0;
const loan = (person: string, amount: number, extra: Partial<LoanRec> = {}): LoanRec => {
  n++;
  return { id: `l${n}`, type: 'loan', owner: 'a', person, amount, label: '', date: '2026-12-10', createdAt: n, updatedAt: n, by: 'x', ...extra };
};

describe('prêts', () => {
  const s = snapshotOf([
    ...defaultRecords('Jess', 'Léa', 'd', 1),
    loan('Marie', 50), loan('marie ', 20), loan('Marie', 30, { back: true }),
    loan('Paul', 10.1), loan('Paul', 10.1, { back: true }),
    loan('Inès', 60), loan('Karim', 99, { owner: 'b' })
  ]);
  it('regroupe par personne, déduit ce qui est rendu, et trie', () => {
    const list = loansByPerson(s, 'a');
    expect(list.map((p) => [p.key, p.due])).toEqual([['inès', 60], ['marie', 40], ['paul', 0]]);
    expect(loansTotal(list)).toBe(100);
    expect(loansByPerson(s, 'b').map((p) => p.name)).toEqual(['Karim']);
  });
  it('ne change rien au budget', () => {
    expect(monthSummary(s, 'a', '2026-12').perso).toBe(0);
  });
});
