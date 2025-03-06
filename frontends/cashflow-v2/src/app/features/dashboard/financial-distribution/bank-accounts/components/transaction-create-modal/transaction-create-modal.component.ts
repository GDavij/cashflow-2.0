import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModalComponent } from "../../../../../../components/modal/modal.component";
import { BankAccount } from '../../../../../../models/financial-distribution/bank-account';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { FormFieldComponent } from "../../../../../../components/form-field/form-field.component";
import { InputComponent } from "../../../../../../components/input/input.component";
import { SelectComponent } from "../../../../../../components/select/select.component";
import { SelectContainerComponent } from "../../../../../../components/select/select-container/select-container.component";
import { Option } from '../../../../../../components/select/select.models';
import { SelectOptionComponent } from "../../../../../../components/select/select-option/select-option.component";
import { FinancialBoundariesService } from '../../../../../../services/financial-boundaries.service';
import { CacheService } from '../../../../../../services/cache.service';
import { TransactionsService } from '../../../../../../services/transactions.service';
import { CheckmarkComponent } from "../../../../../../components/checkmark/checkmark.component";
import { DateHelper } from '../../../../../../helpers/date.helper';
import { ButtonComponent } from "../../../../../../components/button/button.component";
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-transaction-create-modal',
  imports: [ModalComponent, FormFieldComponent, InputComponent, SelectComponent, SelectContainerComponent, SelectOptionComponent, CheckmarkComponent, FormsModule, ReactiveFormsModule, ButtonComponent],
  templateUrl: './transaction-create-modal.component.html',
  styleUrl: './transaction-create-modal.component.scss'
})
export class TransactionCreateModalComponent implements OnInit {

  categoriesOptions: Option<number>[] = [];
  transactionTypesOptions: Option<number>[] = [];
  isCreatingTransaction: boolean = false;
  form!: FormGroup;

  currentBankAccount: BankAccount = inject(DIALOG_DATA);

  constructor(
    private readonly _fb: FormBuilder,
    private readonly _transactionsService: TransactionsService,
    private readonly _financialBoundariesService: FinancialBoundariesService,
    private readonly _cacheService: CacheService,
    private readonly _router: Router) 
  { }

  ngOnInit(): void {
    this.loadTransactionTypes();
    this.loadCategories();
    this.createForm();    
  }

  createForm(): void {
    this.form = this._fb.group({
      description: [null, [Validators.required]],
      amount: [0.01, [Validators.required, Validators.min(0.01)]],
      doneAt: [DateHelper.currentDateIgnoreTime, [Validators.required]],
      transactionType: [null, [Validators.required]],
      gonnaUseBoundary: [null, [Validators.required]],
     })

     this.form.valueChanges.subscribe(value => {
      if (value.gonnaUseBoundary != this.form.value.gonnaUseBoundary && value.gonnaUseBoundary) {
        this.form.addControl('category', this._fb.control(null, [Validators.required]))
      } else if (value.gonnaUseBoundary != this.form.value.gonnaUseBoundary && !value.gonnaUseBoundary) {
        this.form.removeControl('category')
      }
     })
  }

  createTransaction(): void {

  }

  createRecurrencyInstead(): void {

  }

  gonnaDefineBoundaryForTransaction(): boolean {
    return this.form.get('gonnaUseBoundary')?.value;
  }

  private loadTransactionTypes(): void {
    const { subject } = this._transactionsService.listTypes()
  
    subject.subscribe(types => {
      this.transactionTypesOptions = types.map(type => ({ label: type.name, value: type.id }))
    })
  }

  private loadCategories(): void {
    const { subject } = this._cacheService.getOrResolveTo(() => this._financialBoundariesService.listCategories(), "categories");
    
    subject.subscribe(categories => {
      this.categoriesOptions = categories.map(category => ({ label: category.name, value: category.id }))
    });
  }
}
