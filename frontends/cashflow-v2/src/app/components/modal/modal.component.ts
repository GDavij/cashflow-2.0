import { Component, inject, Inject, Input } from '@angular/core';
import { BankAccount } from '../../models/financial-distribution/bank-account';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ButtonComponent } from "../button/button.component";

@Component({
  selector: 'app-modal',
  imports: [ButtonComponent],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss'
})
export class ModalComponent {

  private readonly _dialogRef = inject(DialogRef);

  @Input({ required: true }) title: string = 'Untitled Modal';

  close() {
    this._dialogRef.close();
  }
}
