import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  BucketOperation,
  CashflowStoreService,
  TransactionDirection,
} from '../../state/cashflow-store.service';

@Component({
  selector: 'app-transaction-create',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe],
  templateUrl: './transaction-create.component.html',
})
export class TransactionCreateComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  readonly store = inject(CashflowStoreService);

  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    bucketId: [this.store.buckets()[0]?.id ?? 1, [Validators.required]],
    operation: ['add' as BucketOperation, [Validators.required]],
    amount: [100 as number | null, [Validators.required, Validators.min(0.01)]],
    direction: ['expense' as TransactionDirection, [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(2)]],
    categoryId: [null as number | null],
  });

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly selectedBucket = computed(() => {
    const id = Number(this.formValue().bucketId ?? 0);
    return this.store.buckets().find((b) => b.id === id) ?? null;
  });

  readonly projectedBalance = computed(() => {
    const bucket = this.selectedBucket();
    if (!bucket) return 0;
    const val = this.formValue();
    const amount = Number(val.amount ?? 0);
    const op = val.operation ?? 'add';
    return this.store.computeNextBucketBalance(bucket.balance, Number.isFinite(amount) ? amount : 0, op);
  });

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.errorMessage.set('Preencha descrição, bucket e um valor maior que zero.');
      return;
    }

    const raw = this.form.getRawValue();
    this.errorMessage.set(null);

    this.store.saveTransaction({
      bucketId: Number(raw.bucketId),
      operation: raw.operation ?? 'add',
      amount: Number(raw.amount),
      direction: raw.direction ?? 'expense',
      description: raw.description ?? '',
      categoryId: raw.categoryId ? Number(raw.categoryId) : null,
    });

    void this.router.navigate(['/transactions']);
  }
}
