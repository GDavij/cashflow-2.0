import { TestBed } from '@angular/core/testing';
import { CashflowStoreService } from './cashflow-store.service';
import {
  TEST_BUCKETS,
  TEST_CATEGORIES,
  buildTestTransactions,
} from '../testing/cashflow-fixtures';

describe('CashflowStoreService', () => {
  let store: CashflowStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(CashflowStoreService);
    store.seedFixtures(TEST_CATEGORIES, TEST_BUCKETS, buildTestTransactions());
  });

  it('should compute add, remove, and set (overwrite) bucket operations accurately', () => {
    const initial = store.buckets().find((b) => b.id === 1)!.balance;

    store.saveTransaction({
      description: 'Teste adicionar',
      amount: 100,
      direction: 'income',
      bucketId: 1,
      operation: 'add',
      categoryId: null,
    });
    expect(store.buckets().find((b) => b.id === 1)!.balance).toBe(initial + 100);

    store.saveTransaction({
      description: 'Teste definir',
      amount: 777,
      direction: 'income',
      bucketId: 1,
      operation: 'set',
      categoryId: null,
    });
    expect(store.buckets().find((b) => b.id === 1)!.balance).toBe(777);

    store.undoLast();
    expect(store.buckets().find((b) => b.id === 1)!.balance).toBe(initial + 100);
  });

  it('should strictly reject full card number (PAN) or CVV in saveBucket', () => {
    expect(() =>
      store.saveBucket({
        id: 1,
        kind: 'card',
        nickname: 'Cartão Teste',
        balance: 100,
        goal: null,
        active: true,
        brand: 'Visa',
        last4: '1234',
        expiry: '08/29',
        cardType: 'credito',
        cardNumber: '4111111111111234',
      }),
    ).toThrow(/CVV|Número completo/i);

    expect(() =>
      store.saveBucket({
        id: 1,
        kind: 'card',
        nickname: 'Cartão Teste',
        balance: 100,
        goal: null,
        active: true,
        brand: 'Visa',
        last4: '1234',
        expiry: '08/29',
        cardType: 'credito',
        cvv: '999',
      }),
    ).toThrow(/CVV|Número completo/i);
  });
});
