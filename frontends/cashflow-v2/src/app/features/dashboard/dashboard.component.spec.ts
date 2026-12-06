import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CashflowStoreService } from '../../state/cashflow-store.service';
import {
  TEST_BUCKETS,
  TEST_CATEGORIES,
  buildTestTransactions,
} from '../../testing/cashflow-fixtures';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(CashflowStoreService).seedFixtures(
      TEST_CATEGORIES,
      TEST_BUCKETS,
      buildTestTransactions(),
    );
  });

  it('should render guided step and 3 canonical flow cards', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Categorias');
    expect(el.textContent).toContain('Transações');
    expect(el.textContent).toContain('Buckets');
  });
});
