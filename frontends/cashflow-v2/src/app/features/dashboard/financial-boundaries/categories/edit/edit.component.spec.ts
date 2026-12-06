import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EditComponent } from './edit.component';

describe('Category EditComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create category form', () => {
    const fixture = TestBed.createComponent(EditComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.form.controls.name).toBeTruthy();
  });
});
