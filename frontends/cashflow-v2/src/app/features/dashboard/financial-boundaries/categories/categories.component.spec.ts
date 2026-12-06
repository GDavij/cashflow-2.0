import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CategoriesComponent } from './categories.component';

describe('CategoriesComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoriesComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should list seeded categories', () => {
    const fixture = TestBed.createComponent(CategoriesComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Reserva calma');
  });
});
