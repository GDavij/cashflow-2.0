import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BucketDetailComponent } from './bucket-detail.component';

describe('BucketDetailComponent', () => {
  it('should advance from front to back step on card bucket and never render PAN or CVV inputs', async () => {
    await TestBed.configureTestingModule({
      imports: [BucketDetailComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BucketDetailComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.step()).toBe(1);
    expect(el.querySelector('#card-cvv')).toBeNull();
    expect(el.querySelector('#card-number')).toBeNull();

    fixture.componentInstance.goToBackStep();
    fixture.detectChanges();
    expect(fixture.componentInstance.step()).toBe(2);
    expect(el.querySelector('#card-expiry')).toBeTruthy();
  });

  it('should render cash bucket in single step without back face', async () => {
    await TestBed.configureTestingModule({
      imports: [BucketDetailComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '3' }) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BucketDetailComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('sem verso');
    expect(el.querySelector('#card-next-btn')).toBeNull();
  });
});
