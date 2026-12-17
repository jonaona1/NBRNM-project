import {
  getLoanDeadlines,
  getDepositDeadlines,
  getIncomeTypes,
  IncomeType
} from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import savedDeposits from '../data/deposit.json';
import savedLoans from '../data/loan.json';

const API = 'https://sporedi.nbrm.mk/to/api/public/';

// Field names are spelled exactly as the API sends them ("interesetRate...", "depozitId").
export type Loan = {
  loanId: number; bankDescription: string; incomeTypeDescription: string; interesetRateTypeDescription: string;
  foreignExchangeClause: boolean; loanTypeDescription: string; isLoanSecured: boolean; currencyDescription: string;
  maxAmount: number; deadlineMonths: number; nominalInterestRate: number; totalCostRate: number;
  additionalData: string; urlLoan: string; timestamp: string;
};
export type Deposit = {
  depozitId: number; bankDescription: string; interesetRateTypeDescription: string; currencyDescription: string;
  /** Named "max" by the API, but the banks' texts show it is the MINIMUM deposit. */
  maxAmount: number;
  deadlineMonths: number; isSightDeposit: boolean; nominalInterestRate: number;
  additionalData: string; urlDeposit: string; timestamp: string;
};
type Source = 'loading' | 'live' | 'saved';
type Store = {
  loans: Loan[];
  deposits: Deposit[];
  source: Source;
  reload: () => void;
  loanDeadlines: number[];
  depositDeadlines: number[];
  incomeTypes: IncomeType[];
};

async function load<T>(name: string): Promise<T[]> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 10000);
  try {
    const res = await fetch(API + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: '{}', signal: stop.signal,
    });
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    const json = await res.json();
    const list = Array.isArray(json.data) ? json.data : json.data?.data; // some endpoints nest data twice
    if (!Array.isArray(list) || !list.length) throw new Error(`${name}: empty`);
    return list;
  } finally { clearTimeout(timer); }
}

const Ctx = createContext<Store>(null as any);
export const useData = () => useContext(Ctx);


export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState({
    loans: savedLoans as Loan[],
    deposits: savedDeposits as Deposit[]
  });

  const [source, setSource] = useState<Source>('loading');

  // New API states
  const [loanDeadlines, setLoanDeadlines] = useState<number[]>([]);
  const [depositDeadlines, setDepositDeadlines] = useState<number[]>([]);
  const [incomeTypes, setIncomeTypes] = useState<IncomeType[]>([]);

  // Load loans and deposits
  const reload = useCallback(async () => {
    setSource('loading');

    try {
      const [loans, deposits] = await Promise.all([
        load<Loan>('loan'),
        load<Deposit>('deposit')
      ]);

      setData({ loans, deposits });
      setSource('live');

      AsyncStorage.setItem(
        'offers',
        JSON.stringify({ loans, deposits })
      ).catch(() => {});

    } catch (e) {
      console.log('API not available, using saved data:', e);

      try {
        const s = await AsyncStorage.getItem('offers');
        if (s) setData(JSON.parse(s));
      } catch {}

      setSource('saved');
    }
  }, []);

  // Load existing APIs
  useEffect(() => {
    reload();
  }, [reload]);

  // Load the three new APIs
  useEffect(() => {
    getLoanDeadlines()
      .then(setLoanDeadlines)
      .catch(e => console.log('Loan deadlines error:', e));

    getDepositDeadlines()
      .then(setDepositDeadlines)
      .catch(e => console.log('Deposit deadlines error:', e));

    getIncomeTypes()
      .then(setIncomeTypes)
      .catch(e => console.log('Income types error:', e));
  }, []);

  return (
    <Ctx.Provider
      value={{
        ...data,
        source,
        reload,
        loanDeadlines,
        depositDeadlines,
        incomeTypes
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const shortBank = (s: string) => s.replace(/\s*(АД|AД|ДОО)\s+(Скопје|Битола)$/u, '').replace(/\s+-\s+Скопје$/, '');
export const CUR: Record<string, string> = { МКД: 'MKD', ЕУР: 'EUR', УСД: 'USD' };
export const money = (n: number, cur?: string) =>
  Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (cur ? ` ${CUR[cur] ?? cur}` : '');

export const pct = (n: number) =>
  n.toFixed(3)
    .replace(/0$/, '')
    .replace('.', ',') + '%';
    
export const day = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');
