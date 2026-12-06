import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CashflowStoreService } from '../../state/cashflow-store.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  readonly store = inject(CashflowStoreService);

  readonly nextStep = computed(() => {
    const uncategorized = this.store.uncategorizedCount();
    if (uncategorized > 0) {
      return {
        badge: 'Próximo passo ideal',
        title: `Você tem ${uncategorized} movimentação(ões) sem categoria`,
        description:
          'Categorize suas transações para manter seus limites e o progresso dos buckets sempre em dia.',
        ctaLabel: 'Ir para Transações',
        route: '/transactions',
      };
    }

    return {
      badge: 'Fluxo em dia',
      title: 'Tudo categorizado — registre um novo movimento ou confira seus buckets',
      description:
        'Cada transação atualiza seu bucket (Adicionar, Remover ou Definir) e recalcula suas metas.',
      ctaLabel: 'Nova transação',
      route: '/transactions/new',
    };
  });
}
