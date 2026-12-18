import { createContext, ReactNode, useContext, useState } from 'react';
import { Kind, startFilters } from './select';

/**
 * What the person answered and chose, separately for loans and deposits. Shared by Search and Comparison, so nothing
 * is entered twice. `amount` and `years` are null until they are changed: then the usual ones are used.
 */
export type Chosen = { ids: number[]; amount: number | null; years: number | null; filters: Record<string, string> };
type Value = { chosen: Record<Kind, Chosen>; change: (kind: Kind, p: Partial<Chosen> | ((o: Chosen) => Partial<Chosen>)) => void };
const Ctx = createContext<Value | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<Record<Kind, Chosen>>(() => ({
    loan: { ids: [], amount: null, years: null, filters: startFilters('loan') }, deposit: { ids: [], amount: null, years: null, filters: startFilters('deposit') },
  }));
  const change: Value['change'] = (kind, p) => setChosen((o) => ({ ...o, [kind]: { ...o[kind], ...(typeof p === 'function' ? p(o[kind]) : p) } }));
  return <Ctx.Provider value={{ chosen, change }}>{children}</Ctx.Provider>;
}
export const useSelection = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('SelectionProvider is missing');
  return v;
};
