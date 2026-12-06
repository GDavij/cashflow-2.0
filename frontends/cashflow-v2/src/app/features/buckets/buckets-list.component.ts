import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CashflowStoreService } from '../../state/cashflow-store.service';

@Component({
  selector: 'app-buckets-list',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './buckets-list.component.html',
})
export class BucketsListComponent {
  readonly store = inject(CashflowStoreService);
}
