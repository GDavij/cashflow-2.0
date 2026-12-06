import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CashflowStoreService } from '../../state/cashflow-store.service';

@Component({
  selector: 'app-administrative',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './administrative.component.html',
  styleUrl: './administrative.component.scss',
})
export class AdministrativeComponent {
  readonly store = inject(CashflowStoreService);
}
