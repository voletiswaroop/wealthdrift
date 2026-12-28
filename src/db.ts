import { openDB, type DBSchema } from 'idb';
export type Tx = {
  id: string;
  userId: string;
  type: 'expense' | 'income' | 'payment';
  amount: number;
  currency: string;
  merchantRaw: string;
  merchantNormalized: string;
  categoryId: string;
  date: string;
  timestamp: number;
  note: string;
  createdAt: number;
  updatedAt: number;
  isRecurring?: boolean;
  recurrenceNextDate?: string;
  recurrenceEndDate?: string;
  recurringFromId?: string;
};
export type Schema = {
  transactions: Tx;
  categories: {
    id: string;
    userId: string;
    name: string;
    icon: string;
    color: string;
    type: 'expense' | 'income';
    isDefault: boolean;
    isArchived?: boolean;
    sortOrder: number;
  };
  budgets: { id: string; userId: string; month: string; categoryId: string; limitAmount: number };
  liabilities: {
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
  merchant_rules: {
    id: string;
    userId: string;
    matchType: 'exact' | 'contains';
    matchValue: string;
    targetCategoryId: string;
    autoApplyFuture: boolean;
    priority: number;
  };
  notification_logs: {
    notificationId: string;
    userId: string;
    status: string;
    scheduledFor: string;
  };
  sync_queue: { id: string; userId: string; createdAt: number };
};
export const userId = localStorage.getItem('wf-user') || 'local-demo';
export const dbPromise = openDB<Schema>(`WealthFlowDB_${userId}`, 1, {
  upgrade(db) {
    const t = db.createObjectStore('transactions', { keyPath: 'id' });
    t.createIndex('by-date', 'date');
    t.createIndex('by-category', 'categoryId');
    t.createIndex('by-merchant', 'merchantNormalized');
    t.createIndex('by-category-date', ['categoryId', 'date']);
    const c = db.createObjectStore('categories', { keyPath: 'id' });
    c.createIndex('by-type', 'type');
    db.createObjectStore('budgets', { keyPath: 'id' }).createIndex('by-month', 'month');
    const l = db.createObjectStore('liabilities', { keyPath: 'id' });
    l.createIndex('by-due-date', 'nextDueDate');
    l.createIndex('by-kind', 'kind');
    db.createObjectStore('merchant_rules', { keyPath: 'id' });
    db.createObjectStore('notification_logs', { keyPath: 'notificationId' });
    db.createObjectStore('sync_queue', { keyPath: 'id' });
  },
});
export const seed = async () => {
  const db = await dbPromise;
  const cats = [
    ['food', 'Food & dining', '🍜', '#fb923c', 5000],
    ['transport', 'Transport', '🚗', '#818cf8', 5000],
    ['shopping', 'Shopping', '🛍️', '#f472b6', 5000],
    ['housing', 'Housing', '🏠', '#38bdf8', 25000],
    ['health', 'Health', '✚', '#34d399', 5000],
    ['groceries', 'Groceries', '🛒', '#159b78', 10000],
    ['personal-care', 'Personal Care', '🧴', '#d97706', 5000],
    ['income', 'Income', '↗', '#10b981', 0],
  ] as const;
  for (let i = 0; i < cats.length; i++) {
    const [id, name, icon, color, budget] = cats[i];
    if (!(await db.get('categories', id)))
      await db.put('categories', {
        id,
        userId,
        name,
        icon,
        color,
        type: id === 'income' ? 'income' : 'expense',
        isDefault: true,
        sortOrder: i,
      });
    if (budget > 0) {
      const month = new Date().toISOString().slice(0, 7),
        budgetId = `${month}_${id}`;
      if (!(await db.get('budgets', budgetId)))
        await db.put('budgets', {
          id: budgetId,
          userId,
          month,
          categoryId: id,
          limitAmount: budget * 100,
        });
    }
  }
  const starterSamples = [
    ['Swiggy', 480, 'food', 'expense'],
    ['Uber India', 320, 'transport', 'expense'],
    ['Salary Credit', 145000, 'income', 'income'],
    ['Zomato', 650, 'food', 'expense'],
    ['Pharmacy', 870, 'health', 'expense'],
  ] as const;
  for (const tx of await db.getAll('transactions')) {
    const match = starterSamples.some(
      ([merchant, amount, categoryId, type]) =>
        tx.userId === userId &&
        tx.merchantRaw === merchant &&
        tx.amount === amount * 100 &&
        tx.categoryId === categoryId &&
        tx.type === type &&
        tx.note === '',
    );
    if (match) await db.delete('transactions', tx.id);
  }
  for (const liability of await db.getAll('liabilities')) {
    const sampleCard =
      liability.institution === 'HDFC Bank' &&
      liability.name === 'Regalia' &&
      liability.last4 === '4821' &&
      liability.currentBalance === 1845000 &&
      liability.creditLimit === 10000000;
    const sampleLoan =
      liability.kind === 'loan' &&
      liability.institution.toLowerCase() === 'sbi' &&
      liability.name.toLowerCase().includes('home loan');
    const sampleHdfcLoan =
      liability.kind === 'loan' &&
      liability.institution.toLowerCase() === 'hdfc home loan' &&
      liability.name.toLowerCase() === 'home loan' &&
      liability.currentBalance === 50000000 &&
      liability.emiAmount === 10000000;
    if (liability.userId === userId && (sampleCard || sampleLoan || sampleHdfcLoan))
      await db.delete('liabilities', liability.id);
  }
};
