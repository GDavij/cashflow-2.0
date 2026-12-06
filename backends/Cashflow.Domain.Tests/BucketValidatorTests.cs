using System.Text.Json;
using Cashflow.Domain.Features.Buckets;
using Shouldly;

namespace Cashflow.Domain.Tests;

public class BucketValidatorTests
{
    [Theory]
    [InlineData("pan")]
    [InlineData("cardNumber")]
    [InlineData("fullNumber")]
    [InlineData("cvv")]
    [InlineData("cvc")]
    [InlineData("securityCode")]
    public void Validate_ShouldRejectCommand_WhenForbiddenPciFieldIsPresent(string forbiddenKey)
    {
        // Arrange
        var validator = new CreateBucketCommandValidator();
        var command = new CreateBucketCommand(
            Kind: "card",
            Nickname: "Cartão Principal",
            Goal: null,
            Brand: "Mastercard",
            Last4: "4821",
            Expiry: "08/29",
            CardType: "credito")
        {
            ExtraFields = new Dictionary<string, JsonElement>
            {
                [forbiddenKey] = JsonDocument.Parse("\"4111111111114821\"").RootElement
            }
        };

        // Act
        var result = validator.Validate(command);

        // Assert
        result.IsValid.ShouldBeFalse();
        result.Errors.ShouldContain(e => e.ErrorMessage.Contains("PCI", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public void Validate_ShouldPass_WhenCardContainsOnlySafeMetadata()
    {
        // Arrange
        var validator = new CreateBucketCommandValidator();
        var command = new CreateBucketCommand(
            Kind: "card",
            Nickname: "Cartão Alimentação",
            Goal: null,
            Brand: "Elo",
            Last4: "1094",
            Expiry: "11/28",
            CardType: "voucher");

        // Act
        var result = validator.Validate(command);

        // Assert
        result.IsValid.ShouldBeTrue();
    }

    [Fact]
    public void Validate_ShouldRejectUpdate_WhenCvvIsPresent()
    {
        // Arrange
        var validator = new UpdateBucketCommandValidator();
        var command = new UpdateBucketCommand(
            Nickname: "Cartão Atualizado",
            Goal: null,
            Active: true,
            Brand: "Visa",
            Last4: "9912",
            Expiry: "12/30",
            CardType: "debito")
        {
            ExtraFields = new Dictionary<string, JsonElement>
            {
                ["cvv"] = JsonDocument.Parse("\"123\"").RootElement
            }
        };

        // Act
        var result = validator.Validate(command);

        // Assert
        result.IsValid.ShouldBeFalse();
    }
}
