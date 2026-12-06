import { Component, ElementRef, OnInit, ViewChild, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  BucketItem,
  CardType,
  CashflowStoreService,
} from '../../state/cashflow-store.service';
import { Bucket3dPreviewComponent } from './bucket-3d-preview.component';

@Component({
  selector: 'app-bucket-detail',
  imports: [ReactiveFormsModule, RouterLink, Bucket3dPreviewComponent],
  templateUrl: './bucket-detail.component.html',
})
export class BucketDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly store = inject(CashflowStoreService);

  readonly bucket = signal<BucketItem | null>(null);
  readonly step = signal<1 | 2>(1);
  readonly errorMessage = signal<string | null>(null);

  @ViewChild('expiryInput') expiryInput?: ElementRef<HTMLInputElement>;

  readonly form = this.fb.group({
    nickname: ['', [Validators.required, Validators.minLength(2)]],
    brand: ['Mastercard'],
    cardType: ['credito' as CardType],
    last4: [''],
    expiry: [''],
    balance: [0, [Validators.required]],
    goal: [null as number | null],
    active: [true],
  });

  constructor() {
    effect(() => {
      const buckets = this.store.buckets();
      if (!this.bucket() && buckets.length > 0) {
        this.syncBucketFromStore();
      }
    });
  }

  ngOnInit(): void {
    this.syncBucketFromStore();
  }

  private syncBucketFromStore(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const found = this.store.buckets().find((b) => b.id === id) ?? this.store.buckets()[0] ?? null;
    if (found) {
      this.bucket.set(found);
      this.form.patchValue({
        nickname: found.nickname,
        brand: found.brand ?? 'Mastercard',
        cardType: found.cardType ?? 'credito',
        last4: found.last4 ?? '',
        expiry: found.expiry ?? '',
        balance: found.balance,
        goal: found.goal,
        active: found.active,
      });
    }
  }

  goToBackStep(): void {
    const current = this.bucket();
    if (!current || current.kind !== 'card') return;

    this.form.controls.nickname.markAsTouched();
    const last4 = (this.form.controls.last4.value ?? '').replace(/\D/g, '');
    if (this.form.controls.nickname.invalid || last4.length !== 4) {
      this.errorMessage.set('Informe o apelido e os últimos 4 dígitos do cartão antes de avançar.');
      return;
    }

    this.errorMessage.set(null);
    this.step.set(2);
    setTimeout(() => {
      this.expiryInput?.nativeElement.focus();
    }, 0);
  }

  goToFrontStep(): void {
    this.errorMessage.set(null);
    this.step.set(1);
  }

  onSubmit(): void {
    const current = this.bucket();
    if (!current) return;

    this.form.markAllAsTouched();
    const raw = this.form.getRawValue();

    try {
      this.store.saveBucket({
        id: current.id,
        kind: current.kind,
        nickname: raw.nickname ?? '',
        balance: Number(raw.balance ?? 0),
        goal: raw.goal !== null && raw.goal !== undefined ? Number(raw.goal) : null,
        active: Boolean(raw.active),
        brand: raw.brand,
        last4: raw.last4,
        expiry: raw.expiry,
        cardType: raw.cardType ?? 'credito',
      });
      this.errorMessage.set(null);
      void this.router.navigate(['/buckets']);
    } catch (err) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Não foi possível salvar o bucket.');
    }
  }
}
