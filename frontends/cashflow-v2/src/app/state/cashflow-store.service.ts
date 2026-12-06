import { Injectable, computed, signal } from '@angular/core';

export type BoundaryType = 'none' | 'money' | 'percentage';
export type BucketKind = 'card' | 'cash';
export type CardType = 'credito' | 'debito' | 'voucher';
export type BucketOperation = 'add' | 'remove' | 'set';
export type TransactionDirection = 'income' | 'expense';

export interface CategoryItem {
  id: number;
  name: string;
  boundaryType: BoundaryType;
  boundaryValue: number | null;
  bucketName: string | null;
  active: boolean;
}

/**
 * Representa um bucket financeiro.
 * Regra de segurança: cartões armazenam APENAS apelido, bandeira, últimos 4 dígitos,
 * validade (MM/AA) e tipo (crédito/débito/voucher). Nunca número completo ou CVV.
 */
export interface BucketItem {
  id: number;
  kind: BucketKind;
  nickname: string;
  balance: number;
  goal: number | null;
  active: boolean;
  brand: string | null;
  last4: string | null;
  expiry: string | null;
  cardType: CardType | null;
}

export interface TransactionItem {
  id: number;
  description: string;
  amount: number;
  direction: TransactionDirection;
  bucketId: number;
  operation: BucketOperation;
  categoryId: number | null;
  doneAt: string;
}

export interface SaveCategoryInput {
  id?: number;
  name: string;
  boundaryType: BoundaryType;
  boundaryValue: number | null;
  bucketName: string | null;
  active: boolean;
}

export interface SaveTransactionInput {
  description: string;
  amount: number;
  direction: TransactionDirection;
  bucketId: number;
  operation: BucketOperation;
  categoryId: number | null;
}

export interface SaveBucketInput {
  id: number;
  kind: BucketKind;
  nickname: string;
  balance: number;
  goal: number | null;
  active: boolean;
  brand?: string | null;
  last4?: string | null;
  expiry?: string | null;
  cardType?: CardType | null;
  [extraKey: string]: unknown;
}

export interface ToastState {
  message: string;
  canUndo: boolean;
}

interface SnapshotState {
  categories: CategoryItem[];
  buckets: BucketItem[];
  transactions: TransactionItem[];
}

const INITIAL_CATEGORIES: CategoryItem[] = [
  { id: 1, name: 'Renda', boundaryType: 'none', boundaryValue: null, bucketName: null, active: true },
  { id: 2, name: 'Moradia', boundaryType: 'money', boundaryValue: 2200, bucketName: null, active: true },
  { id: 3, name: 'Alimentação', boundaryType: 'percentage', boundaryValue: 20, bucketName: null, active: true },
  { id: 4, name: 'Reserva calma', boundaryType: 'money', boundaryValue: 5000, bucketName: 'Reserva calma', active: true },
];

const INITIAL_BUCKETS: BucketItem[] = [
  {
    id: 1,
    kind: 'card',
    nickname: 'Cartão Café Principal',
    balance: 2450,
    goal: null,
    active: true,
    brand: 'Mastercard',
    last4: '4821',
    expiry: '08/29',
    cardType: 'credito',
  },
  {
    id: 2,
    kind: 'card',
    nickname: 'Cartão Alimentação',
    balance: 920,
    goal: null,
    active: true,
    brand: 'Elo',
    last4: '1094',
    expiry: '11/28',
    cardType: 'voucher',
  },
  {
    id: 3,
    kind: 'cash',
    nickname: 'Dinheiro & Reserva calma',
    balance: 3200,
    goal: 5000,
    active: true,
    brand: null,
    last4: null,
    expiry: null,
    cardType: null,
  },
];

function buildInitialTransactions(): TransactionItem[] {
  const base: TransactionItem[] = [
    { id: 1, description: 'Salário mensal (exemplo)', amount: 5800, direction: 'income', bucketId: 3, operation: 'add', categoryId: 1, doneAt: '2026-12-06' },
    { id: 2, description: 'Aluguel apartamento (exemplo)', amount: 1850, direction: 'expense', bucketId: 1, operation: 'remove', categoryId: 2, doneAt: '2026-12-05' },
    { id: 3, description: 'Aporte Reserva calma (exemplo)', amount: 1200, direction: 'income', bucketId: 3, operation: 'add', categoryId: 4, doneAt: '2026-12-04' },
    { id: 4, description: 'Feira orgânica (exemplo)', amount: 240, direction: 'expense', bucketId: 2, operation: 'remove', categoryId: null, doneAt: '2026-12-03' },
  ];

  for (let i = 5; i <= 28; i++) {
    base.push({
      id: i,
      description: `Movimento de demonstração #${i}`,
      amount: 45 + (i % 5) * 25,
      direction: i % 4 === 0 ? 'income' : 'expense',
      bucketId: (i % 3) + 1,
      operation: i % 4 === 0 ? 'add' : 'remove',
      categoryId: i % 6 === 0 ? null : ((i % 4) + 1),
      doneAt: `2026-11-${String(Math.max(1, 30 - i)).padStart(2, '0')}`,
    });
  }
  return base;
}

const FORBIDDEN_CARD_FIELDS = ['cardNumber', 'pan', 'fullNumber', 'cvv', 'cvc', 'securityCode'];

@Injectable({ providedIn: 'root' })
export class CashflowStoreService {
  readonly categories = signal<CategoryItem[]>(INITIAL_CATEGORIES);
  readonly buckets = signal<BucketItem[]>(INITIAL_BUCKETS);
  readonly transactions = signal<TransactionItem[]>(buildInitialTransactions());
  readonly toast = signal<ToastState | null>(null);
  readonly theme = signal<'light' | 'dark'>(this.detectInitialTheme());

  private lastSnapshot: SnapshotState | null = null;
  private nextCategoryId = 5;
  private nextTransactionId = 29;

  readonly totalBalance = computed(() =>
    this.buckets().reduce((sum, bucket) => sum + (bucket.active ? bucket.balance : 0), 0),
  );

  readonly monthlyExpenses = computed(() =>
    this.transactions()
      .filter((tx) => tx.direction === 'expense')
      .reduce((sum, tx) => sum + tx.amount, 0),
  );

  readonly uncategorizedCount = computed(
    () => this.transactions().filter((tx) => tx.categoryId === null).length,
  );

  readonly reserveBucket = computed(
    () => this.buckets().find((b) => b.kind === 'cash') ?? this.buckets()[0] ?? null,
  );

  readonly reserveProgressPercent = computed(() => {
    const bucket = this.reserveBucket();
    if (!bucket || !bucket.goal || bucket.goal <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((bucket.balance / bucket.goal) * 100)));
  });

  toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset['theme'] = next;
    }
  }

  saveCategory(input: SaveCategoryInput): CategoryItem {
    this.captureSnapshot();
    const trimmed = input.name.trim();
    if (trimmed.length < 2) {
      throw new Error('Nome da categoria deve ter pelo menos 2 caracteres.');
    }

    if (input.id) {
      let updated!: CategoryItem;
      this.categories.update((items) =>
        items.map((item) => {
          if (item.id !== input.id) return item;
          updated = { ...input, id: item.id, name: trimmed };
          return updated;
        }),
      );
      this.showToast(`Categoria "${updated.name}" atualizada.`, true);
      return updated;
    }

    const created: CategoryItem = {
      ...input,
      id: this.nextCategoryId++,
      name: trimmed,
    };
    this.categories.update((items) => [created, ...items]);
    this.showToast(`Categoria "${created.name}" criada.`, true);
    return created;
  }

  deleteCategory(id: number): void {
    this.captureSnapshot();
    const target = this.categories().find((c) => c.id === id);
    this.categories.update((items) => items.filter((c) => c.id !== id));
    this.transactions.update((items) =>
      items.map((tx) => (tx.categoryId === id ? { ...tx, categoryId: null } : tx)),
    );
    this.showToast(`Categoria "${target?.name ?? ''}" removida.`, true);
  }

  saveTransaction(input: SaveTransactionInput): TransactionItem {
    this.captureSnapshot();
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error('Informe um valor maior que zero.');
    }
    const bucket = this.buckets().find((b) => b.id === input.bucketId);
    if (!bucket) {
      throw new Error('Selecione um bucket válido.');
    }

    const newBalance = this.computeNextBucketBalance(bucket.balance, input.amount, input.operation);
    this.buckets.update((items) =>
      items.map((b) => (b.id === bucket.id ? { ...b, balance: newBalance } : b)),
    );

    const created: TransactionItem = {
      id: this.nextTransactionId++,
      description: input.description.trim(),
      amount: input.amount,
      direction: input.direction,
      bucketId: input.bucketId,
      operation: input.operation,
      categoryId: input.categoryId,
      doneAt: new Date().toISOString().slice(0, 10),
    };
    this.transactions.update((items) => [created, ...items]);

    const opLabel =
      input.operation === 'add'
        ? 'adicionado ao'
        : input.operation === 'remove'
          ? 'removido do'
          : 'definido no';
    this.showToast(`Movimento salvo e saldo ${opLabel} bucket "${bucket.nickname}".`, true);
    return created;
  }

  assignTransactionCategory(txId: number, categoryId: number | null): void {
    this.captureSnapshot();
    this.transactions.update((items) =>
      items.map((tx) => (tx.id === txId ? { ...tx, categoryId } : tx)),
    );
    this.showToast('Categoria da transação atualizada.', true);
  }

  deleteTransaction(txId: number): void {
    this.captureSnapshot();
    this.transactions.update((items) => items.filter((tx) => tx.id !== txId));
    this.showToast('Transação removida.', true);
  }

  /**
   * Salva atualização de bucket aplicando bloqueio estrito contra PAN completo ou CVV.
   */
  saveBucket(input: SaveBucketInput): BucketItem {
    for (const forbidden of FORBIDDEN_CARD_FIELDS) {
      if (forbidden in input && input[forbidden] !== undefined && input[forbidden] !== null) {
        throw new Error('Número completo do cartão e CVV não podem ser coletados ou armazenados.');
      }
    }

    const sanitizedLast4 = input.kind === 'card' ? (input.last4 ?? '').replace(/\D/g, '') : null;
    if (input.kind === 'card') {
      if (!sanitizedLast4 || sanitizedLast4.length !== 4) {
        throw new Error('Informe exatamente os últimos 4 dígitos do cartão.');
      }
      if (!input.expiry || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(input.expiry.trim())) {
        throw new Error('Validade deve seguir o formato MM/AA.');
      }
    }

    this.captureSnapshot();
    let updated!: BucketItem;
    this.buckets.update((items) =>
      items.map((item) => {
        if (item.id !== input.id) return item;
        updated = {
          id: item.id,
          kind: input.kind,
          nickname: input.nickname.trim(),
          balance: input.balance,
          goal: input.goal,
          active: input.active,
          brand: input.kind === 'card' ? (input.brand?.trim() || 'Mastercard') : null,
          last4: sanitizedLast4,
          expiry: input.kind === 'card' ? input.expiry!.trim() : null,
          cardType: input.kind === 'card' ? (input.cardType ?? 'credito') : null,
        };
        return updated;
      }),
    );

    this.showToast(`Bucket "${updated.nickname}" atualizado com segurança.`, true);
    return updated;
  }

  computeNextBucketBalance(current: number, amount: number, op: BucketOperation): number {
    switch (op) {
      case 'add':
        return current + amount;
      case 'remove':
        return current - amount;
      case 'set':
        return amount;
    }
  }

  undoLast(): void {
    if (!this.lastSnapshot) return;
    this.categories.set(this.lastSnapshot.categories);
    this.buckets.set(this.lastSnapshot.buckets);
    this.transactions.set(this.lastSnapshot.transactions);
    this.lastSnapshot = null;
    this.toast.set({ message: 'Última alteração desfeita.', canUndo: false });
  }

  dismissToast(): void {
    this.toast.set(null);
  }

  private captureSnapshot(): void {
    this.lastSnapshot = {
      categories: this.categories().map((c) => ({ ...c })),
      buckets: this.buckets().map((b) => ({ ...b })),
      transactions: this.transactions().map((t) => ({ ...t })),
    };
  }

  private showToast(message: string, canUndo: boolean): void {
    this.toast.set({ message, canUndo });
  }

  private detectInitialTheme(): 'light' | 'dark' {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }
}
