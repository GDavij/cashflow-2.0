using Cashflow.Domain.Entities;
using Cashflow.Domain.Enums;
using Shouldly;

namespace Cashflow.Domain.Tests;

public class BucketTests
{
    [Fact]
    public void ApplyOperation_ShouldIncreaseBalance_WhenOperationIsAdd()
    {
        // Arrange
        var bucket = Bucket.Create(BucketKind.Cash, "Reserva calma", goal: 5000m);

        // Act
        bucket.ApplyOperation(1200m, BucketOperation.Add, TransactionDirection.Income);

        // Assert
        bucket.Balance.ShouldBe(1200m);
    }

    [Fact]
    public void ApplyOperation_ShouldDecreaseBalance_WhenOperationIsRemove()
    {
        // Arrange
        var bucket = Bucket.Create(BucketKind.Cash, "Carteira");
        bucket.ApplyOperation(500m, BucketOperation.Add, TransactionDirection.Income);

        // Act
        bucket.ApplyOperation(180m, BucketOperation.Remove, TransactionDirection.Expense);

        // Assert
        bucket.Balance.ShouldBe(320m);
    }

    [Fact]
    public void ApplyOperation_ShouldOverwriteBalance_WhenOperationIsSet()
    {
        // Arrange
        var bucket = Bucket.Create(BucketKind.Card, "Cartão Café", cardBrand: "Mastercard", cardLast4: "4821", cardExpiry: "08/29", cardType: CardType.Credito);
        bucket.ApplyOperation(2450m, BucketOperation.Add, TransactionDirection.Income);

        // Act
        bucket.ApplyOperation(1000m, BucketOperation.Set, TransactionDirection.Expense);

        // Assert
        bucket.Balance.ShouldBe(1000m);
    }
}
