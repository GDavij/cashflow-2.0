import { Component, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ButtonComponent } from '../button/button.component';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  matCheckBoxOutlineBlankRound,
  matCheckBoxRound,
  matCheckRound,
  matCircleRound,
} from '@ng-icons/material-icons/round';

@Component({
  selector: 'app-checkmark',
  imports: [ButtonComponent, NgIcon],
  templateUrl: './checkmark.component.html',
  styleUrl: './checkmark.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckmarkComponent),
      multi: true,
    },
    provideIcons({ matCheckBoxRound, matCheckBoxOutlineBlankRound }),
  ],
})
export class CheckmarkComponent implements ControlValueAccessor {
  value: boolean = false;
  disabled: boolean = false;

  onChange(value: boolean) {}

  onTouched() {}

  writeValue(obj: any): void {
    this.value = obj;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  toggle() {
    this.writeValue(!this.value);
    this.onChange(this.value);
  }

  //#region <<Methods to Bind>>
  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => {}): void {
    this.onTouched = fn;
  }

  //#endregion
}
