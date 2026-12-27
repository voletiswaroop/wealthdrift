import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Check, Pencil, Plus, Search, X } from 'lucide-react';
import { dbPromise, userId } from '../db';
import type { Category, Transaction } from '../types';
import { budgetLimitToCents, defaultBudgetForCategory } from '../utils/finance';

const icons = ['🍜', '🛒', '🚗', '⚡', '🛍️', '🏠', '✚', '🎬', '↗', '💼'];
const colors = ['#10B981', '#159b78', '#334155', '#d97706', '#f59e0b', '#3b82f6'];
const month = new Date().toISOString().slice(0, 7);

type MerchantRule = {
  id: string;
  userId: string;
  matchType: 'exact' | 'contains';
  matchValue: string;
  targetCategoryId: string;
  autoApplyFuture: boolean;
  priority: number;
};

export default function CategoriesPage({
  onRefresh,
  ready,
}: {
  onRefresh: () => Promise<void>;
  ready: boolean;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgetLimits, setBudgetLimits] = useState<Record<string, number>>({});
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<Category | null | undefined>();
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [icon, setIcon] = useState(icons[0]);
  const [color, setColor] = useState(colors[0]);
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [budget, setBudget] = useState('');
  const [budgetError, setBudgetError] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordDraft, setKeywordDraft] = useState('');

  const refresh = async () => {
    const db = await dbPromise;
    const [savedCategories, savedTransactions, savedBudgets] = await Promise.all([
      db.getAll('categories'),
      db.getAll('transactions'),
      db.getAll('budgets'),
    ]);
    setCategories(
      (savedCategories as Category[]).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    );
    setTransactions(savedTransactions as Transaction[]);
    setBudgetLimits(
      Object.fromEntries(
        savedBudgets
          .filter((row) => row.month === month)
          .map((row) => [row.categoryId, row.limitAmount / 100]),
      ),
    );
  };

  useEffect(() => {
    if (ready) void refresh();
  }, [ready]);

  const open = async (category?: Category) => {
    if (category) setEditingCategory(category);
    setActive(category ?? null);
    setName(category?.name ?? '');
    setNameError('');
    setIcon(category?.icon ?? icons[0]);
    setColor(category?.color ?? colors[0]);
    setType(category?.type ?? 'expense');
    setBudgetError('');
    setBudget(
      category
        ? String(budgetLimits[category.id] ?? defaultBudgetForCategory(category.id, category.name))
        : '',
    );
    setKeywordDraft('');
    if (category) {
      const db = await dbPromise;
      const rules = await db.getAll('merchant_rules');
      setKeywords(
        rules
          .filter((rule: MerchantRule) => rule.targetCategoryId === category.id)
          .map((rule: MerchantRule) => rule.matchValue),
      );
    } else setKeywords([]);
  };

  const startNewCategory = () => {
    setActive(null);
    setName('');
    setNameError('');
    setIcon(icons[0]);
    setColor(colors[0]);
    setType('expense');
    setBudget('');
    setBudgetError('');
    setKeywords([]);
    setKeywordDraft('');
  };

  const returnToEdit = () => {
    if (editingCategory) void open(editingCategory);
    else setActive(undefined);
  };

  const addKeyword = () => {
    const value = keywordDraft.trim().replace(/,$/, '');
    if (value && !keywords.some((keyword) => keyword.toLowerCase() === value.toLowerCase()))
      setKeywords((current) => [...current, value]);
    setKeywordDraft('');
  };

  const onKeywordKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addKeyword();
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setNameError('Category name cannot be blank.');
      return;
    }

    const db = await dbPromise;
    const savedCategories = (await db.getAll('categories')) as Category[];
    const duplicate = savedCategories.some(
      (category) =>
        category.id !== active?.id &&
        category.name.trim().toLowerCase() === normalizedName.toLowerCase(),
    );
    if (duplicate) {
      setNameError('A category with this name already exists.');
      return;
    }
    const budgetValue = budget.trim() ? Number(budget) : undefined;
    const budgetLimit = budgetValue === undefined ? undefined : budgetLimitToCents(budgetValue);
    if (budgetValue !== undefined && budgetLimit === undefined) {
      setBudgetError('Enter a non-negative budget amount that can be stored safely.');
      return;
    }
    setNameError('');
    setBudgetError('');

    const categoryId = active?.id ?? crypto.randomUUID();
    const row: Category = {
      id: categoryId,
      userId,
      name: normalizedName,
      icon,
      color,
      type,
      isDefault: active?.isDefault ?? false,
      sortOrder: active?.sortOrder ?? categories.length,
    };
    await db.put('categories', row);

    const budgetId = `${month}_${categoryId}`;
    if (budgetLimit !== undefined) {
      await db.put('budgets', {
        id: budgetId,
        userId,
        month,
        categoryId,
        limitAmount: budgetLimit,
      });
    } else {
      await db.delete('budgets', budgetId);
    }

    const oldRules = await db.getAll('merchant_rules');
    await Promise.all(
      oldRules
        .filter((rule: MerchantRule) => rule.targetCategoryId === categoryId)
        .map((rule: MerchantRule) => db.delete('merchant_rules', rule.id)),
    );
    await Promise.all(
      keywords.map((keyword, index) => {
        const rule: MerchantRule = {
          id: `${categoryId}_${index}_${keyword.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          userId,
          matchType: 'contains',
          matchValue: keyword,
          targetCategoryId: categoryId,
          autoApplyFuture: true,
          priority: index,
        };
        return db.put('merchant_rules', rule);
      }),
    );

    setActive(undefined);
    await refresh();
    await onRefresh();
  };

  const archiveCategory = async () => {
    if (!active || !window.confirm(`Archive ${active.name}? Existing transactions will be kept.`))
      return;
    const db = await dbPromise;
    const tx = db.transaction(['categories', 'budgets'], 'readwrite');
    const budgets = await tx.objectStore('budgets').getAll();
    await Promise.all(
      budgets
        .filter((row) => row.categoryId === active.id)
        .map((row) => tx.objectStore('budgets').delete(row.id)),
    );
    await tx.objectStore('categories').put({ ...active, isArchived: true });
    await tx.done;
    setActive(undefined);
    await refresh();
    await onRefresh();
  };

  const normalizedQuery = query.trim().toLowerCase();
  const shownCategories = categories.filter(
    (category) => !category.isArchived && category.name.toLowerCase().includes(normalizedQuery),
  );

  return (
    <section className="categories-page">
      <div className="categories-heading">
        <div className="categories-heading-copy">
          <span className="eyebrow">YOUR ORGANIZATION</span>
          <h1>Categories</h1>
          <p>Keep spending organized with your own categories.</p>
        </div>
        <button className="category-add" onClick={() => void open()}>
          <Plus size={17} /> Add
        </button>
      </div>
      <label className="category-search">
        <Search size={16} />
        <input
          placeholder="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="category-grid category-grid-mobile">
        {shownCategories.map((category) => {
          const count = transactions.filter(
            (transaction) => transaction.categoryId === category.id,
          ).length;
          return (
            <button
              className="category-tile"
              key={category.id}
              type="button"
              aria-label={`Edit ${category.name}`}
              onClick={() => void open(category)}
            >
              <span
                className="category-tile-icon"
                style={{ color: category.color, background: `${category.color}25` }}
              >
                {category.icon}
              </span>
              <b className="category-tile-name">{category.name}</b>
              <span className="category-tile-budget">
                ₹
                {(
                  budgetLimits[category.id] ?? defaultBudgetForCategory(category.id, category.name)
                ).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className="category-tile-count">
                {count} {count === 1 ? 'Transaction' : 'Transactions'}
              </span>
              <span className="category-edit" aria-hidden="true">
                <Pencil size={14} />
              </span>
            </button>
          );
        })}
        {shownCategories.length === 0 && <p className="category-empty">No categories found.</p>}
      </div>

      {active !== undefined && (
        <div
          className="overlay category-overlay"
          onMouseDown={(event) => event.target === event.currentTarget && setActive(undefined)}
        >
          <form className="modal category-sheet" onSubmit={save}>
            <div className="category-sheet-handle" />
            <div className="category-sheet-tabs">
              <button type="button" className={active ? 'selected' : ''} onClick={returnToEdit}>
                Edit Category
              </button>
              <button
                type="button"
                className={!active ? 'selected' : ''}
                onClick={startNewCategory}
              >
                New Category
              </button>
              <button
                type="button"
                aria-label="Close category editor"
                onClick={() => setActive(undefined)}
              >
                <X size={17} />
              </button>
            </div>
            <label className="category-field">
              <span>Category Name</span>
              <input
                autoFocus
                maxLength={32}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameError('');
                }}
                placeholder="e.g. Home & Rent"
                required
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'category-name-error' : undefined}
              />
              {nameError && (
                <span id="category-name-error" className="category-name-error" role="alert">
                  {nameError}
                </span>
              )}
            </label>
            <div className="category-field">
              <span>Icon &amp; Color Picker</span>
              <div className="category-color-row">
                {colors.map((option) => (
                  <button
                    type="button"
                    key={option}
                    aria-label={`Choose ${option}`}
                    className={color === option ? 'selected' : ''}
                    style={{ background: option }}
                    onClick={() => setColor(option)}
                  >
                    {color === option && <Check size={16} />}
                  </button>
                ))}
              </div>
              <div className="category-icon-row">
                {icons.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={icon === option ? 'selected' : ''}
                    onClick={() => setIcon(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <label className="category-field">
              <span>Monthly Budget Limit</span>
              <div className="category-budget-input">
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={budget}
                  aria-invalid={Boolean(budgetError)}
                  aria-describedby={budgetError ? 'category-budget-error' : undefined}
                  onChange={(event) => {
                    setBudget(event.target.value);
                    setBudgetError('');
                  }}
                  placeholder="0.00"
                />
              </div>
              {budgetError && (
                <span
                  id="category-budget-error"
                  className="budget-limit-error"
                  role="alert"
                >
                  {budgetError}
                </span>
              )}
            </label>
            <div className="category-field">
              <span>Transaction Type</span>
              <div className="category-type">
                <button
                  type="button"
                  className={type === 'expense' ? 'selected' : ''}
                  onClick={() => setType('expense')}
                >
                  Expense
                </button>
                <button
                  type="button"
                  className={type === 'income' ? 'selected' : ''}
                  onClick={() => setType('income')}
                >
                  Income
                </button>
              </div>
            </div>
            <div className="category-field">
              <span>Merchant Auto-Match keywords</span>
              <div className="keyword-input">
                <input
                  value={keywordDraft}
                  onChange={(event) => setKeywordDraft(event.target.value)}
                  onKeyDown={onKeywordKeyDown}
                  onBlur={addKeyword}
                  placeholder="Type a keyword and press Enter"
                />
              </div>
              <div className="keyword-chips">
                {keywords.map((keyword) => (
                  <button
                    type="button"
                    key={keyword}
                    onClick={() =>
                      setKeywords((current) => current.filter((item) => item !== keyword))
                    }
                  >
                    {keyword}
                    <X size={12} />
                  </button>
                ))}
              </div>
            </div>
            <button className="category-save" type="submit">
              Save Category
            </button>
            {active && (
              <button
                className="category-archive"
                type="button"
                onClick={() => void archiveCategory()}
              >
                Archive Category
              </button>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
