import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  CashflowStoreService,
  TransactionItem,
} from '../../state/cashflow-store.service';

type TxFilter = 'all' | 'uncategorized' | 'bucket-reserva' | 'income' | 'expense';

@Component({
  selector: 'app-transactions-list',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './transactions-list.component.html',
})
export class TransactionsListComponent implements AfterViewInit, OnDestroy {
  readonly store = inject(CashflowStoreService);

  readonly filter = signal<TxFilter>('all');
  readonly pageSize = 10;
  readonly visibleCount = signal(this.pageSize);
  readonly loadAnnouncement = signal('');
  readonly pendingDelete = signal<TransactionItem | null>(null);

  @ViewChild('scrollSentinel') scrollSentinel?: ElementRef<HTMLDivElement>;
  @ViewChild('deleteDialog') deleteDialog?: ElementRef<HTMLDialogElement>;

  private observer: IntersectionObserver | null = null;

  readonly filteredTransactions = computed(() => {
    const activeFilter = this.filter();
    const reserveCatId = this.store.categories().find((c) => c.bucketName === 'Reserva calma')?.id;

    return this.store.transactions().filter((tx) => {
      switch (activeFilter) {
        case 'uncategorized':
          return tx.categoryId === null;
        case 'bucket-reserva':
          return reserveCatId !== undefined && tx.categoryId === reserveCatId;
        case 'income':
          return tx.direction === 'income';
        case 'expense':
          return tx.direction === 'expense';
        default:
          return true;
      }
    });
  });

  readonly visibleTransactions = computed(() =>
    this.filteredTransactions().slice(0, this.visibleCount()),
  );

  readonly totalCount = computed(() =>
    this.filter() === 'all'
      ? Math.max(this.filteredTransactions().length, this.store.totalTransactionsCount())
      : this.filteredTransactions().length,
  );

  readonly hasMore = computed(
    () =>
      this.visibleCount() < this.filteredTransactions().length ||
      (this.filter() === 'all' && this.store.hasNextTransactionPage()),
  );

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver !== 'undefined' && this.scrollSentinel) {
      this.observer = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting) && this.hasMore()) {
          this.loadMore();
        }
      });
      this.observer.observe(this.scrollSentinel.nativeElement);
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  setFilter(next: TxFilter): void {
    this.filter.set(next);
    this.visibleCount.set(this.pageSize);
    this.loadAnnouncement.set('');
  }

  loadMore(): void {
    const loadedTotal = this.filteredTransactions().length;
    const total = this.totalCount();
    const nextCount = Math.min(total, this.visibleCount() + this.pageSize);
    this.visibleCount.set(nextCount);
    if (
      this.filter() === 'all' &&
      nextCount > loadedTotal &&
      this.store.hasNextTransactionPage()
    ) {
      this.store.loadMoreTransactions();
    }
    this.loadAnnouncement.set(`Exibindo ${Math.min(nextCount, loadedTotal)} de ${total} transações.`);
  }

  bucketLabel(bucketId: number): string {
    const bucket = this.store.buckets().find((b) => b.id === bucketId);
    if (!bucket) return 'Bucket';
    if (bucket.kind === 'card' && bucket.cardType) {
      return `${bucket.nickname} (${bucket.cardType})`;
    }
    return bucket.nickname;
  }

  onCategoryChange(txId: number, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.assignTransactionCategory(txId, value ? Number(value) : null);
  }

  openDeleteConfirm(tx: TransactionItem): void {
    this.pendingDelete.set(tx);
    this.deleteDialog?.nativeElement.showModal();
  }

  cancelDelete(): void {
    this.deleteDialog?.nativeElement.close();
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (target) {
      this.store.deleteTransaction(target.id);
    }
    this.deleteDialog?.nativeElement.close();
    this.pendingDelete.set(null);
  }
}
