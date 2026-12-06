import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdministrativeComponent } from './administrative.component';

describe('AdministrativeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministrativeComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should render navigation links and theme toggle', () => {
    const fixture = TestBed.createComponent(AdministrativeComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Cashflow 2.0');
    expect(el.querySelector('#theme-toggle')).toBeTruthy();
  });
});
