namespace Cashflow.Domain.Enums;

public enum BucketKind : short
{
    Card = 1,
    Cash = 2,
    Other = 3
}

public enum CardType : short
{
    Credito = 1,
    Debito = 2,
    Voucher = 3
}

public enum BucketOperation : short
{
    Add = 1,
    Remove = 2,
    Set = 3
}

public enum TransactionDirection : short
{
    Income = 1,
    Expense = 2
}
