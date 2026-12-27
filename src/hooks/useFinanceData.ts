import { useCallback, useEffect, useMemo, useState } from 'react';
import { dbPromise, seed, userId } from '../db';
import type { Category, Transaction } from '../types';
export type Liability = {
  id: string;
  userId: string;
  kind: 'credit_card' | 'loan';
  name: string;
  institution: string;
  last4: string;
  currentBalance: number;
  creditLimit: number;
  emiAmount: number;
  nextDueDate: string;
  autopayEnabled: boolean;
};
export function useFinanceData(month: string) {
  const [transactions, setTransactions] = useState<Transaction[]>([]),
    [categories, setCategories] = useState<Category[]>([]),
    [liabilities, setLiabilities] = useState<Liability[]>([]),
    [budgets, setBudgets] = useState<Record<string, number>>({}),
    [ready, setReady] = useState(false);
  const refresh = useCallback(async () => {
    const db = await dbPromise;
    setTransactions(await db.getAll('transactions'));
    setCategories((await db.getAll('categories')) as Category[]);
    setLiabilities((await db.getAll('liabilities')) as Liability[]);
    const values = await db.getAll('budgets');
    setBudgets(Object.fromEntries(values.map((x) => [x.categoryId, x.limitAmount / 100])));
  }, []);
  useEffect(() => {
    let mounted = true;
    seed().then(async () => {
      await refresh();
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [refresh]);
  const monthly = useMemo(
    () => transactions.filter((t) => t.date.startsWith(month)),
    [transactions, month],
  );
  const saveTransaction = useCallback(
    async (
      input: Omit<
        Transaction,
        | 'userId'
        | 'currency'
        | 'merchantNormalized'
        | 'timestamp'
        | 'note'
        | 'createdAt'
        | 'updatedAt'
      >,
      previous?: Transaction,
    ) => {
      const db = await dbPromise,
        normalizedMerchant = input.merchantRaw.trim().toLowerCase(),
        rules = await db.getAll('merchant_rules'),
        match = previous
          ? undefined
          : rules
              .filter(
                (rule) =>
                  rule.autoApplyFuture &&
                  normalizedMerchant.includes(rule.matchValue.toLowerCase()),
              )
              .sort((a, b) => a.priority - b.priority)[0],
        now = Date.now(),
        row: Transaction = {
          ...input,
          categoryId: match?.targetCategoryId ?? input.categoryId,
          userId,
          currency: 'INR',
          merchantNormalized: normalizedMerchant,
          timestamp: new Date(input.date).getTime(),
          note: '',
          createdAt: previous?.createdAt ?? now,
          updatedAt: now,
        };
      await db.put('transactions', row);
      await refresh();
    },
    [refresh],
  );
  const deleteTransaction = useCallback(
    async (id: string) => {
      await (await dbPromise).delete('transactions', id);
      await refresh();
    },
    [refresh],
  );
  const markLiabilityPaid = useCallback(
    async (id: string) => {
      const db = await dbPromise,
        liability = await db.get('liabilities', id);
      if (!liability) return;
      const paid = liability.kind === 'loan' ? liability.emiAmount : liability.currentBalance,
        next = new Date(liability.nextDueDate + 'T00:00:00');
      next.setMonth(next.getMonth() + 1);
      await db.put('liabilities', {
        ...liability,
        currentBalance: Math.max(0, liability.currentBalance - paid),
        nextDueDate: next.toISOString().slice(0, 10),
      });
      await refresh();
    },
    [refresh],
  );
  const saveBudget = useCallback(
    async (categoryId: string, value: number) => {
      await (
        await dbPromise
      ).put('budgets', {
        id: `${month}_${categoryId}`,
        userId,
        month,
        categoryId,
        limitAmount: Math.round(value * 100),
      });
      setBudgets((prev) => ({ ...prev, [categoryId]: value }));
    },
    [month],
  );
  return {
    transactions,
    categories,
    liabilities,
    budgets,
    monthly,
    ready,
    saveTransaction,
    deleteTransaction,
    saveBudget,
    markLiabilityPaid,
    refresh,
  };
}
