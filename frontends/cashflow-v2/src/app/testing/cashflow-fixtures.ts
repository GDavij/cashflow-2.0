import {
  BucketItem,
  CategoryItem,
  TransactionItem,
} from '../state/cashflow-store.service';

export const TEST_CATEGORIES: CategoryItem[] = [
  { id: 1, name: 'Renda', boundaryType: 'none', boundaryValue: null, bucketName: null, active: true },
  { id: 2, name: 'Moradia', boundaryType: 'money', boundaryValue: 2200, bucketName: null, active: true },
  { id: 3, name: 'Alimentação', boundaryType: 'percentage', boundaryValue: 20, bucketName: null, active: true },
  { id: 4, name: 'Reserva calma', boundaryType: 'money', boundaryValue: 5000, bucketName: 'Reserva calma', active: true },
];

export const TEST_BUCKETS: BucketItem[] = [
  {
    id: 1,
    kind: 'card',
    nickname: 'Cartão Café Principal',
    balance: 2450,
    goal: null,
    active: true,
    brand: 'Mastercard',
    last4: '4821',
    expiry: '08/29',
    cardType: 'credito',
  },
  {
    id: 2,
    kind: 'card',
    nickname: 'Cartão Alimentação',
    balance: 920,
    goal: null,
    active: true,
    brand: 'Elo',
    last4: '1094',
    expiry: '11/28',
    cardType: 'voucher',
  },
  {
    id: 3,
    kind: 'cash',
    nickname: 'Dinheiro & Reserva calma',
    balance: 3200,
    goal: 5000,
    active: true,
    brand: null,
    last4: null,
    expiry: null,
    cardType: null,
  },
];

export function buildTestTransactions(): TransactionItem[] {
  const base: TransactionItem[] = [
    { id: 1, description: 'Salário mensal (exemplo)', amount: 5800, direction: 'income', bucketId: 3, operation: 'add', categoryId: 1, doneAt: '2026-12-06' },
    { id: 2, description: 'Aluguel apartamento (exemplo)', amount: 1850, direction: 'expense', bucketId: 1, operation: 'remove', categoryId: 2, doneAt: '2026-12-05' },
    { id: 3, description: 'Aporte Reserva calma (exemplo)', amount: 1200, direction: 'income', bucketId: 3, operation: 'add', categoryId: 4, doneAt: '2026-12-04' },
    { id: 4, description: 'Feira orgânica (exemplo)', amount: 240, direction: 'expense', bucketId: 2, operation: 'remove', categoryId: null, doneAt: '2026-12-03' },
  ];

  for (let i = 5; i <= 28; i++) {
    base.push({
      id: i,
      description: `Movimento de demonstração #${i}`,
      amount: 45 + (i % 5) * 25,
      direction: i % 4 === 0 ? 'income' : 'expense',
      bucketId: (i % 3) + 1,
      operation: i % 4 === 0 ? 'add' : 'remove',
      categoryId: i % 6 === 0 ? null : ((i % 4) + 1),
      doneAt: `2026-11-${String(Math.max(1, 30 - i)).padStart(2, '0')}`,
    });
  }
  return base;
}
