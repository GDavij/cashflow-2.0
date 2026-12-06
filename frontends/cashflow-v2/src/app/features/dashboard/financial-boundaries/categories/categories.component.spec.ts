import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CashflowStoreService } from '../../../../state/cashflow-store.service';
import {
  TEST_BUCKETS,
  TEST_CATEGORIES,
  buildTestTransactions,
} from '../../../../testing/cashflow-fixtures';
import { CategoriesComponent } from './categories.component';

describe('CategoriesComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoriesComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(CashflowStoreService).seedFixtures(
      TEST_CATEGORIES,
      TEST_BUCKETS,
      buildTestTransactions(),
    );
  });

  it('should list seeded categories', () => {
    const fixture = TestBed.createComponent(CategoriesComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Reserva calma');
  });
});
