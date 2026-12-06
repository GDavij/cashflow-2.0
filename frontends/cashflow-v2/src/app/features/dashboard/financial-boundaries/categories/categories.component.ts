import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CashflowStoreService, CategoryItem } from '../../../../state/cashflow-store.service';

@Component({
  selector: 'app-categories',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss',
})
export class CategoriesComponent {
  readonly store = inject(CashflowStoreService);
  readonly pendingDelete = signal<CategoryItem | null>(null);

  @ViewChild('deleteDialog') deleteDialog?: ElementRef<HTMLDialogElement>;

  openDeleteConfirm(category: CategoryItem): void {
    this.pendingDelete.set(category);
    this.deleteDialog?.nativeElement.showModal();
  }

  cancelDelete(): void {
    this.deleteDialog?.nativeElement.close();
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (target) {
      this.store.deleteCategory(target.id);
    }
    this.deleteDialog?.nativeElement.close();
    this.pendingDelete.set(null);
  }
}
