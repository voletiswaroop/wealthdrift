export type TransactionType = 'expense' | 'income';
export type Transaction = {
  id: string;
  userId: string;
  type: TransactionType;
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
};
export type Category = {
  id: string;
  userId?: string;
  name: string;
  icon: string;
  color: string;
  type: TransactionType;
  isDefault?: boolean;
  isArchived?: boolean;
  sortOrder?: number;
};
