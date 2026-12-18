import { createContext, ReactNode, useContext, useState } from 'react';
import type { Kind } from './select';

/** The chosen offers (by id), the amount and the loan length, separately for loans and deposits. Shared, so the comparison can read it. */
type Chosen = { ids: number[]; amount: number | null; years: number | null };
type Value = { chosen: Record<Kind, Chosen>; setIds: (kind: Kind, ids: number[]) => void; setAmount: (kind: Kind, amount: number | null) => void; setYears: (years: number | null) => void };
const Ctx = createContext<Value | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<Record<Kind, Chosen>>({ loan: { ids: [], amount: null, years: null }, deposit: { ids: [], amount: null, years: null } });
  const patch = (kind: Kind, p: Partial<Chosen>) => setChosen((o) => ({ ...o, [kind]: { ...o[kind], ...p } }));
  return <Ctx.Provider value={{ chosen, setIds: (k, ids) => patch(k, { ids }), setAmount: (k, amount) => patch(k, { amount }), setYears: (years) => patch('loan', { years }) }}>{children}</Ctx.Provider>;
}
export const useSelection = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('SelectionProvider is missing');
  return v;
};
