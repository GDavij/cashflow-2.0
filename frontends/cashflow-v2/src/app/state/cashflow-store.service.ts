import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';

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

interface ApiCategory {
  id: number;
  name: string;
  active: boolean;
  boundaryType?: BoundaryType;
  boundaryValue?: number | null;
  bucketName?: string | null;
}

interface ApiPaginatedTransactions {
  items: TransactionItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

interface ApiCreateTransactionResponse {
  transaction: TransactionItem;
  updatedBucketBalance: number;
}

const FORBIDDEN_CARD_FIELDS = ['cardNumber', 'pan', 'fullNumber', 'cvv', 'cvc', 'securityCode'];

@Injectable({ providedIn: 'root' })
export class CashflowStoreService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly apiPath = environment.apiPath;

  readonly categories = signal<CategoryItem[]>([]);
  readonly buckets = signal<BucketItem[]>([]);
  readonly transactions = signal<TransactionItem[]>([]);
  readonly totalTransactionsCount = signal<number>(0);
  readonly currentTransactionPage = signal<number>(1);
  readonly hasNextTransactionPage = signal<boolean>(false);
  readonly toast = signal<ToastState | null>(null);
  readonly theme = signal<'light' | 'dark'>(this.detectInitialTheme());

  private lastSnapshot: SnapshotState | null = null;
  private nextCategoryId = 1;
  private nextTransactionId = 1;

  constructor() {
    if (this.http) {
      this.hydrateFromApi();
    }
  }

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

  /**
   * Used only by unit tests to populate deterministic in-memory fixtures.
   */
  seedFixtures(
    categories: CategoryItem[],
    buckets: BucketItem[],
    transactions: TransactionItem[],
  ): void {
    this.categories.set(categories.map((c) => ({ ...c })));
    this.buckets.set(buckets.map((b) => ({ ...b })));
    this.transactions.set(transactions.map((t) => ({ ...t })));
    this.totalTransactionsCount.set(transactions.length);
    this.hasNextTransactionPage.set(false);
    this.nextCategoryId = Math.max(0, ...categories.map((c) => c.id)) + 1;
    this.nextTransactionId = Math.max(0, ...transactions.map((t) => t.id)) + 1;
  }

  hydrateFromApi(): void {
    if (!this.http) return;

    forkJoin({
      categories: this.http.get<ApiCategory[]>(`${this.apiPath}/categories`),
      buckets: this.http.get<BucketItem[]>(`${this.apiPath}/buckets`),
      transactions: this.http.get<ApiPaginatedTransactions>(`${this.apiPath}/transactions?page=1&pageSize=10`),
    }).subscribe({
      next: ({ categories, buckets, transactions }) => {
        this.categories.set(
          categories.map((c) => ({
            id: c.id,
            name: c.name,
            boundaryType: c.boundaryType ?? 'none',
            boundaryValue: c.boundaryValue ?? null,
            bucketName: c.bucketName ?? null,
            active: c.active,
          })),
        );
        this.buckets.set(buckets);
        this.transactions.set(
          transactions.items.map((t) => ({
            ...t,
            doneAt: String(t.doneAt).slice(0, 10),
          })),
        );
        this.totalTransactionsCount.set(transactions.totalCount);
        this.currentTransactionPage.set(transactions.page);
        this.hasNextTransactionPage.set(transactions.hasNextPage);
        this.nextCategoryId = Math.max(0, ...categories.map((c) => c.id)) + 1;
        this.nextTransactionId = Math.max(0, ...transactions.items.map((t) => t.id)) + 1;
      },
      error: () => {
        // Keep current state in offline/test environments without a live backend.
      },
    });
  }

  loadMoreTransactions(): void {
    if (!this.http || !this.hasNextTransactionPage()) return;
    const nextPage = this.currentTransactionPage() + 1;
    this.http
      .get<ApiPaginatedTransactions>(`${this.apiPath}/transactions?page=${nextPage}&pageSize=10`)
      .subscribe({
        next: (res) => {
          const existingIds = new Set(this.transactions().map((t) => t.id));
          const merged = [
            ...this.transactions(),
            ...res.items
              .filter((t) => !existingIds.has(t.id))
              .map((t) => ({ ...t, doneAt: String(t.doneAt).slice(0, 10) })),
          ];
          this.transactions.set(merged);
          this.totalTransactionsCount.set(res.totalCount);
          this.currentTransactionPage.set(res.page);
          this.hasNextTransactionPage.set(res.hasNextPage);
        },
      });
  }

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

    const bucket = input.bucketName
      ? this.buckets().find((b) => b.nickname === input.bucketName)
      : undefined;

    const payload = {
      name: trimmed,
      maximumBudgetInvestment: input.boundaryType === 'percentage' ? input.boundaryValue : null,
      maximumMoneyInvestment: input.boundaryType === 'money' ? input.boundaryValue : null,
      bucketId: bucket?.id ?? null,
      active: input.active,
    };

    if (input.id) {
      let updated!: CategoryItem;
      this.categories.update((items) =>
        items.map((item) => {
          if (item.id !== input.id) return item;
          updated = { ...input, id: item.id, name: trimmed };
          return updated;
        }),
      );
      this.http?.put(`${this.apiPath}/categories/${input.id}`, payload).subscribe({ error: () => {} });
      this.showToast(`Categoria "${updated.name}" atualizada.`, true);
      return updated;
    }

    const tempId = this.nextCategoryId++;
    const created: CategoryItem = {
      ...input,
      id: tempId,
      name: trimmed,
    };
    this.categories.update((items) => [created, ...items]);
    this.http?.post<{ id: number }>(`${this.apiPath}/categories`, payload).subscribe({
      next: (res) => {
        if (res?.id && res.id !== tempId) {
          this.categories.update((items) =>
            items.map((c) => (c.id === tempId ? { ...c, id: res.id } : c)),
          );
        }
      },
      error: () => {},
    });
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
    this.http?.delete(`${this.apiPath}/categories/${id}`).subscribe({ error: () => {} });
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

    const tempId = this.nextTransactionId++;
    const created: TransactionItem = {
      id: tempId,
      description: input.description.trim(),
      amount: input.amount,
      direction: input.direction,
      bucketId: input.bucketId,
      operation: input.operation,
      categoryId: input.categoryId,
      doneAt: new Date().toISOString().slice(0, 10),
    };
    this.transactions.update((items) => [created, ...items]);
    this.totalTransactionsCount.update((c) => c + 1);

    this.http
      ?.post<ApiCreateTransactionResponse>(`${this.apiPath}/transactions`, {
        bucketId: input.bucketId,
        operation: input.operation,
        amount: input.amount,
        direction: input.direction,
        description: created.description,
        categoryId: input.categoryId,
      })
      .subscribe({
        next: (res) => {
          if (res?.transaction) {
            this.transactions.update((items) =>
              items.map((t) =>
                t.id === tempId
                  ? { ...res.transaction, doneAt: String(res.transaction.doneAt).slice(0, 10) }
                  : t,
              ),
            );
            this.buckets.update((items) =>
              items.map((b) =>
                b.id === input.bucketId ? { ...b, balance: res.updatedBucketBalance } : b,
              ),
            );
          }
        },
        error: () => {},
      });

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
    this.http
      ?.patch(`${this.apiPath}/transactions/${txId}/category`, { categoryId })
      .subscribe({ error: () => {} });
    this.showToast('Categoria da transação atualizada.', true);
  }

  deleteTransaction(txId: number): void {
    this.captureSnapshot();
    this.transactions.update((items) => items.filter((tx) => tx.id !== txId));
    this.totalTransactionsCount.update((c) => Math.max(0, c - 1));
    this.http?.delete(`${this.apiPath}/transactions/${txId}`).subscribe({ error: () => {} });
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

    this.http
      ?.put<BucketItem>(`${this.apiPath}/buckets/${input.id}`, {
        nickname: updated.nickname,
        goal: updated.goal,
        active: updated.active,
        brand: updated.brand,
        last4: updated.last4,
        expiry: updated.expiry,
        cardType: updated.cardType,
      })
      .subscribe({ error: () => {} });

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
