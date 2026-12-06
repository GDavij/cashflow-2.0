using Cashflow.Domain.Entities;
using Cashflow.Domain.Enums;
using Cashflow.Domain.Events.TransactionControl;
using FluentAssertions;
using Xunit;

namespace Cashflow.Domain.Tests;

public sealed class TransactionAndRecurrencyTests
{
    [Fact]
    public void Transaction_ShouldUpdateAccountAndCategory_WhenDistributedAndAssigned()
    {
        // Arrange
        var doneAt = new DateTime(2026, 12, 5, 10, 0, 0, DateTimeKind.Utc);
        var transaction = new Transaction("Monthly salary", doneAt, TransactionMethodType.Deposit, 3000m);
        var account = new BankAccount(1, "Checking");
        var category = new Category("Income");

        // Act
        transaction.DistributeTo(account);
        transaction.UseFor(category);
        var events = transaction.Invoke().ToList();

        // Assert
        account.CurrentValue.Should().Be(3000m);
        transaction.Category.Should().BeSameAs(category);
        transaction.Year.Should().Be(2026);
        transaction.Month.Should().Be(12);
        events.Should().Contain(e => e is DistributedTransactionEvent);
    }

    [Fact]
    public void Recurrency_ShouldPreserveScheduleAndAmount_WhenInitialized()
    {
        // Arrange & Act
        var recurrency = new Recurrency
        {
            RecurrencyTimeId = 1,
            Times = 12,
            TransactionValue = 199.90m,
            TransactionMethodId = (short)TransactionMethodType.Withdrawl
        };

        // Assert
        recurrency.Times.Should().Be(12);
        recurrency.TransactionValue.Should().Be(199.90m);
        recurrency.TransactionMethodId.Should().Be((short)TransactionMethodType.Withdrawl);
    }
}
