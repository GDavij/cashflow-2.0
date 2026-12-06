import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TransactionsListComponent } from './transactions-list.component';

describe('TransactionsListComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionsListComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should paginate with accessible load more button and announce count', () => {
    const fixture = TestBed.createComponent(TransactionsListComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.visibleTransactions().length).toBe(10);
    const loadMoreBtn = fixture.nativeElement.querySelector('#load-more-btn') as HTMLButtonElement;
    expect(loadMoreBtn).toBeTruthy();

    loadMoreBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.visibleTransactions().length).toBe(20);
    expect(fixture.componentInstance.loadAnnouncement()).toContain('Exibindo 20 de');
  });
});
