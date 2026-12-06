import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BoundaryType, CashflowStoreService } from '../../../../../state/cashflow-store.service';

@Component({
  selector: 'app-category-edit',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './edit.component.html',
  styleUrl: './edit.component.scss',
})
export class EditComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly store = inject(CashflowStoreService);

  readonly categoryId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    boundaryType: ['money' as BoundaryType, [Validators.required]],
    boundaryValue: [500 as number | null],
    bucketName: [''],
    active: [true],
  });

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    if (rawId) {
      const id = Number(rawId);
      const existing = this.store.categories().find((c) => c.id === id);
      if (existing) {
        this.categoryId.set(existing.id);
        this.form.patchValue({
          name: existing.name,
          boundaryType: existing.boundaryType,
          boundaryValue: existing.boundaryValue,
          bucketName: existing.bucketName ?? '',
          active: existing.active,
        });
      }
    }
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.errorMessage.set('Revise os campos destacados antes de salvar.');
      return;
    }

    const raw = this.form.getRawValue();
    const boundaryType = raw.boundaryType ?? 'none';
    const boundaryValue = boundaryType === 'none' ? null : Number(raw.boundaryValue ?? 0);

    if (boundaryType === 'money' && (boundaryValue === null || boundaryValue < 0)) {
      this.errorMessage.set('Informe um limite em reais maior ou igual a zero.');
      return;
    }
    if (boundaryType === 'percentage' && (boundaryValue === null || boundaryValue < 1 || boundaryValue > 100)) {
      this.errorMessage.set('Informe um percentual entre 1 e 100.');
      return;
    }

    this.errorMessage.set(null);
    this.store.saveCategory({
      id: this.categoryId() ?? undefined,
      name: raw.name ?? '',
      boundaryType,
      boundaryValue,
      bucketName: raw.bucketName?.trim() ? raw.bucketName.trim() : null,
      active: Boolean(raw.active),
    });

    void this.router.navigate(['/categories']);
  }
}
