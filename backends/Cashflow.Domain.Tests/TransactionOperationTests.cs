using Cashflow.Domain.Entities;
using Cashflow.Domain.Enums;
using Shouldly;

namespace Cashflow.Domain.Tests;

public class TransactionOperationTests
{
    [Fact]
    public void ApplyToBucket_ShouldAllowNullCategoryAndUpdateBucketBalance_WhenCategoryIsOmitted()
    {
        // Arrange
        var bucket = Bucket.Create(BucketKind.Cash, "Reserva calma", goal: 5000m);
        var tx = new Transaction("Ajuste sem categoria", DateTime.UtcNow, TransactionMethodType.Deposit, 750m);

        // Act
        tx.ApplyToBucket(bucket, BucketOperation.Add, TransactionDirection.Income);
        tx.AssignCategory(null);

        // Assert
        tx.CategoryId.ShouldBeNull();
        tx.BucketId.ShouldBe(bucket.Id);
        tx.Operation.ShouldBe(BucketOperation.Add);
        bucket.Balance.ShouldBe(750m);
    }

    [Fact]
    public void RecalculateBalance_ShouldRestorePreviousBalance_WhenSetTransactionIsRemoved()
    {
        // Arrange
        var bucket = Bucket.Create(BucketKind.Cash, "Dinheiro");
        var t1 = new Transaction("Inicial", new DateTime(2026, 12, 1, 10, 0, 0, DateTimeKind.Utc), TransactionMethodType.Deposit, 1000m);
        var t2 = new Transaction("Gasto", new DateTime(2026, 12, 2, 10, 0, 0, DateTimeKind.Utc), TransactionMethodType.Withdrawl, 250m);
        var t3 = new Transaction("Definir", new DateTime(2026, 12, 3, 10, 0, 0, DateTimeKind.Utc), TransactionMethodType.Alter, 3000m);
        t1.ApplyToBucket(bucket, BucketOperation.Add, TransactionDirection.Income);
        t2.ApplyToBucket(bucket, BucketOperation.Remove, TransactionDirection.Expense);
        t3.ApplyToBucket(bucket, BucketOperation.Set, TransactionDirection.Expense);
        bucket.Balance.ShouldBe(3000m);

        // Act
        bucket.RecalculateBalance(new[] { t1, t2 });

        // Assert
        bucket.Balance.ShouldBe(750m);
    }
}
