import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CashflowStoreService } from '../../state/cashflow-store.service';
import {
  TEST_BUCKETS,
  TEST_CATEGORIES,
  buildTestTransactions,
} from '../../testing/cashflow-fixtures';
import { TransactionCreateComponent } from './transaction-create.component';

describe('TransactionCreateComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionCreateComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(CashflowStoreService).seedFixtures(
      TEST_CATEGORIES,
      TEST_BUCKETS,
      buildTestTransactions(),
    );
  });

  it('should render native radio fieldset for bucket operations and compute projected balance', () => {
    const fixture = TestBed.createComponent(TransactionCreateComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('fieldset legend')?.textContent).toContain('Operação no saldo do bucket');
    expect(el.querySelectorAll('input[type="radio"][name="operation"], input[type="radio"]').length).toBe(3);

    fixture.componentInstance.form.patchValue({ operation: 'set', amount: 1500 });
    expect(fixture.componentInstance.projectedBalance()).toBe(1500);
  });
});
