import { useCallback, useEffect, useMemo, useState } from 'react';
import { dbPromise, seed, userId } from '../db';
import type { Category, Transaction } from '../types';
import { advanceLiabilityDueDate } from '../utils/liabilityDates';
import { budgetLimitToCents, isValidBudgetLimitCents } from '../utils/finance';
import { createDueRecurringTransactions, nextMonthlyDate } from '../utils/recurring';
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
    setBudgets(
      Object.fromEntries(
        values
          .filter(
            (value) =>
              value.month === month && isValidBudgetLimitCents(value.limitAmount),
          )
          .map((value) => [value.categoryId, value.limitAmount / 100]),
      ),
    );
  }, [month]);
  useEffect(() => {
    let mounted = true;
    seed().then(async () => {
      await createDueRecurringTransactions(await dbPromise);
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
        merchantRaw = input.merchantRaw.trim();
      if (!merchantRaw) throw new Error('Enter a description.');
      if (!Number.isSafeInteger(input.amount) || input.amount <= 0)
        throw new Error('Enter a valid positive amount.');
      const category = await db.get('categories', input.categoryId);
      if (!category || category.isArchived || category.type !== input.type)
        throw new Error('Choose an active category matching the transaction type.');
      const isRecurring = input.isRecurring === true,
        recurrenceEndDate = isRecurring ? input.recurrenceEndDate || undefined : undefined;
      if (isRecurring && recurrenceEndDate && recurrenceEndDate < nextMonthlyDate(input.date))
        throw new Error('The end date must include at least one monthly repeat.');
      const normalizedMerchant = merchantRaw.toLowerCase(),
        rules = await db.getAll('merchant_rules'),
        candidate = previous
          ? undefined
          : rules
              .filter(
                (rule) =>
                  rule.autoApplyFuture &&
                  normalizedMerchant.includes(rule.matchValue.toLowerCase()),
              )
              .sort((a, b) => a.priority - b.priority)[0];
      const candidateCategory = candidate
        ? await db.get('categories', candidate.targetCategoryId)
        : undefined;
      const match =
        candidateCategory &&
        !candidateCategory.isArchived &&
        candidateCategory.type === input.type
          ? candidate
          : undefined;
      const now = Date.now(),
        row: Transaction = {
          ...input,
          merchantRaw,
          categoryId: match?.targetCategoryId ?? input.categoryId,
          userId,
          currency: 'INR',
          merchantNormalized: normalizedMerchant,
          timestamp: new Date(input.date).getTime(),
          note: '',
          createdAt: previous?.createdAt ?? now,
          updatedAt: now,
          isRecurring,
          recurrenceNextDate: isRecurring
            ? previous?.isRecurring && previous.date === input.date && previous.recurrenceNextDate
              ? previous.recurrenceNextDate
              : nextMonthlyDate(input.date)
            : undefined,
          recurrenceEndDate,
          recurringFromId: previous?.recurringFromId,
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
      const paid = liability.kind === 'loan' ? liability.emiAmount : liability.currentBalance;
      await db.put('liabilities', {
        ...liability,
        currentBalance: Math.max(0, liability.currentBalance - paid),
        nextDueDate: advanceLiabilityDueDate(liability.nextDueDate),
      });
      await refresh();
    },
    [refresh],
  );
  const saveBudget = useCallback(
    async (categoryId: string, value: number) => {
      const limitAmount = budgetLimitToCents(value);
      if (limitAmount === undefined)
        throw new Error('Enter a non-negative budget amount that can be stored safely.');
      const db = await dbPromise;
      const category = await db.get('categories', categoryId);
      if (!category || category.isArchived || category.type !== 'expense')
        throw new Error('Budgets require an active expense category.');
      await db.put('budgets', {
        id: `${month}_${categoryId}`,
        userId,
        month,
        categoryId,
        limitAmount,
      });
      setBudgets((prev) => ({ ...prev, [categoryId]: limitAmount / 100 }));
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
