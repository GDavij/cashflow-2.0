using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Abstractions.RequestPipeline;
using Cashflow.Domain.Entities;
using Cashflow.Domain.Events.FinancialBoundaries;
using Cashflow.Domain.Exceptions.FinancialBoundaries;
using Cashflow.Domain.Features.FinancialBoundaries;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using MockQueryable.Moq;
using Moq;
using Xunit;

namespace Cashflow.Domain.Tests;

public sealed class CategoryTests
{
    [Fact]
    public void Category_ShouldUpdateStateAndRaiseDomainEvents_WhenRenamedAndBoundariesChanged()
    {
        // Arrange
        var category = new Category("Groceries");

        // Act
        category.ChangeNameTo("Food");
        category.UseMaximumMoneyInvestmentOf(500m);
        category.RemoveMaximumMoneyInvestmentBoundary();
        category.UseMaximumBudgetInvestmentOf(25.0);
        category.RemoveMaximumBudgetInvestmentBoundary();
        var events = category.Invoke().ToList();

        // Assert
        category.Name.Should().Be("Food");
        category.MaximumMoneyInvestment.Should().BeNull();
        category.MaximumBudgetInvestment.Should().BeNull();
        events.Should().Contain(e => e is ChangeCategoryNameEvent);
        events.Should().Contain(e => e is DefinedMaximumMoneyInvestmentEvent);
        events.Should().Contain(e => e is RemovedMaximumMoneyInvestmentBoundaryEvent);
        events.Should().Contain(e => e is DefinedMaximumBudgetInvestmentPercentEvent);
        events.Should().Contain(e => e is RemovedMaximumBudgetInvestmentPercentBoundaryEvent);
    }

    [Theory]
    [InlineData("", false)]
    [InlineData("A", false)]
    [InlineData("Utilities", true)]
    public void CreateCategoryRequestValidator_ShouldValidateNameLength_WhenRequestIsValidated(string name, bool expectedValid)
    {
        // Arrange
        var validator = new CreateCategoryRequestValidator();
        var request = new CreateCategoryHandler.Request(name, null, 100m);

        // Act
        var result = validator.Validate(request);

        // Assert
        result.IsValid.Should().Be(expectedValid);
    }

    [Fact]
    public async Task CreateCategoryHandler_ShouldThrow_WhenBothFinancialConstraintsAreProvided()
    {
        // Arrange
        var dbContext = new Mock<ICashflowDbContext>();
        var categories = new List<Category>().BuildMockDbSet();
        dbContext.Setup(c => c.Categories).Returns(categories.Object);

        var user = new Mock<IAuthenticatedUser>();
        user.Setup(u => u.Id).Returns(1L);

        var handler = new CreateCategoryHandler(
            NullLogger<CreateCategoryHandler>.Instance,
            dbContext.Object,
            user.Object);

        // Act
        var act = () => handler.HandleAsync(new CreateCategoryHandler.Request("Travel", 10.0, 500m));

        // Assert
        await act.Should().ThrowAsync<AttempToAddMoreThanOneFinancialConstraintException>();
    }

    [Fact]
    public async Task CreateCategoryHandler_ShouldPersistCategory_WhenRequestIsValidAndUnique()
    {
        // Arrange
        var dbContext = new Mock<ICashflowDbContext>();
        var categories = new List<Category>().BuildMockDbSet();
        dbContext.Setup(c => c.Categories).Returns(categories.Object);
        dbContext.Setup(c => c.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        var user = new Mock<IAuthenticatedUser>();
        user.Setup(u => u.Id).Returns(1L);

        var handler = new CreateCategoryHandler(
            NullLogger<CreateCategoryHandler>.Instance,
            dbContext.Object,
            user.Object);

        // Act
        var response = await handler.HandleAsync(new CreateCategoryHandler.Request("Housing", null, 1500m));

        // Assert
        response.Should().NotBeNull();
        dbContext.Verify(c => c.Categories.Add(It.Is<Category>(cat => cat.Name == "Housing" && cat.MaximumMoneyInvestment == 1500m)), Times.Once);
        dbContext.Verify(c => c.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
