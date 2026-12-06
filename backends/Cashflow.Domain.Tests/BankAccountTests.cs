using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Abstractions.RequestPipeline;
using Cashflow.Domain.Entities;
using Cashflow.Domain.Events.FinancialDistribution;
using Cashflow.Domain.Events.TransactionControl;
using Cashflow.Domain.Exceptions.FinancialDistribution;
using Cashflow.Domain.Features.FinancialDistribution.CreateBankAccount;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using MockQueryable.Moq;
using Moq;
using Xunit;

namespace Cashflow.Domain.Tests;

public sealed class BankAccountTests
{
    [Fact]
    public void BankAccount_ShouldUpdateStateAndRaiseEvents_WhenRenamedAndFundsAltered()
    {
        // Arrange
        var account = new BankAccount(1, "Checking");

        // Act
        account.RenameTo("Primary Checking");
        account.AlterAccountValueTo(250m, DateTime.UtcNow);
        account.HaveCurrentFundsOf(250m);
        var events = account.Invoke().ToList();

        // Assert
        account.Name.Should().Be("Primary Checking");
        account.CurrentValue.Should().Be(250m);
        events.Should().Contain(e => e is BankAccountRenamedEvent);
        events.Should().Contain(e => e is AlterTransactionRegisteredEvent);
    }

    [Theory]
    [InlineData(0, "Checking", false)]
    [InlineData(1, "", false)]
    [InlineData(1, "Checking", true)]
    public void CreateBankAccountRequestValidator_ShouldValidateFields_WhenRequestIsValidated(short type, string name, bool expectedValid)
    {
        // Arrange
        var validator = new CreateBankAccountRequestValidator();
        var request = new CreateBankAccountHandler.Request(type, name, 100m);

        // Act
        var result = validator.Validate(request);

        // Assert
        result.IsValid.Should().Be(expectedValid);
    }

    [Fact]
    public async Task CreateBankAccountHandler_ShouldThrow_WhenAccountTypeDoesNotExist()
    {
        // Arrange
        var dbContext = new Mock<ICashflowDbContext>();
        dbContext.Setup(c => c.AccountTypes).Returns(new List<AccountType>().BuildMockDbSet().Object);
        dbContext.Setup(c => c.BankAccounts).Returns(new List<BankAccount>().BuildMockDbSet().Object);

        var user = new Mock<IAuthenticatedUser>();
        user.Setup(u => u.Id).Returns(1L);

        var handler = new CreateBankAccountHandler(
            NullLogger<CreateBankAccountHandler>.Instance,
            dbContext.Object,
            user.Object);

        // Act
        var act = () => handler.HandleAsync(new CreateBankAccountHandler.Request(99, "Savings", null));

        // Assert
        await act.Should().ThrowAsync<AttemptToCreateBankAccountWithNonExistentAccountTypeException>();
    }

    [Fact]
    public async Task CreateBankAccountHandler_ShouldCreateAccount_WhenTypeExistsAndNameIsUnique()
    {
        // Arrange
        var dbContext = new Mock<ICashflowDbContext>();
        var accountTypes = new List<AccountType> { new() { Id = 1, Name = "Checking" } }.BuildMockDbSet();
        var bankAccounts = new List<BankAccount>().BuildMockDbSet();
        dbContext.Setup(c => c.AccountTypes).Returns(accountTypes.Object);
        dbContext.Setup(c => c.BankAccounts).Returns(bankAccounts.Object);
        dbContext.Setup(c => c.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        var user = new Mock<IAuthenticatedUser>();
        user.Setup(u => u.Id).Returns(1L);

        var handler = new CreateBankAccountHandler(
            NullLogger<CreateBankAccountHandler>.Instance,
            dbContext.Object,
            user.Object);

        // Act
        var response = await handler.HandleAsync(new CreateBankAccountHandler.Request(1, "Main Account", 500m));

        // Assert
        response.Should().NotBeNull();
        dbContext.Verify(c => c.BankAccounts.Add(It.Is<BankAccount>(b => b.Name == "Main Account" && b.AccountTypeId == 1)), Times.Once);
        dbContext.Verify(c => c.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Exactly(2));
    }
}
