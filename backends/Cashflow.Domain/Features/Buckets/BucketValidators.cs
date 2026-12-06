using System.Text.Json;
using FluentValidation;

namespace Cashflow.Domain.Features.Buckets;

internal static class BucketPciValidation
{
    private static readonly HashSet<string> ForbiddenCardKeys = new(StringComparer.OrdinalIgnoreCase)
    {
        "pan",
        "cardnumber",
        "card_number",
        "fullnumber",
        "full_number",
        "number",
        "cvv",
        "cvc",
        "cvv2",
        "securitycode",
        "security_code",
        "pin"
    };

    public static bool HasNoForbiddenPciFields(Dictionary<string, JsonElement>? extraFields)
    {
        if (extraFields is null || extraFields.Count == 0)
        {
            return true;
        }

        return !extraFields.Keys.Any(k => ForbiddenCardKeys.Contains(k));
    }

    public static bool IsValidKind(string? kind) =>
        kind is not null && kind.ToLowerInvariant() is "card" or "cash" or "other";

    public static bool IsValidCardType(string? cardType) =>
        cardType is not null && cardType.ToLowerInvariant() is "credito" or "debito" or "voucher";
}

public sealed class CreateBucketCommandValidator : AbstractValidator<CreateBucketCommand>
{
    public CreateBucketCommandValidator()
    {
        RuleFor(x => x.ExtraFields)
            .Must(BucketPciValidation.HasNoForbiddenPciFields)
            .WithMessage("Full card number (PAN) and CVV are forbidden by PCI policy.");

        RuleFor(x => x.Kind)
            .NotEmpty()
            .Must(BucketPciValidation.IsValidKind)
            .WithMessage("Kind must be 'card', 'cash', or 'other'.");

        RuleFor(x => x.Nickname)
            .NotEmpty()
            .MaximumLength(60);

        RuleFor(x => x.Goal)
            .GreaterThanOrEqualTo(0m)
            .When(x => x.Goal.HasValue);

        When(x => string.Equals(x.Kind, "card", StringComparison.OrdinalIgnoreCase), () =>
        {
            RuleFor(x => x.Brand).NotEmpty().MaximumLength(30);
            RuleFor(x => x.Last4).NotEmpty().Matches(@"^\d{4}$").WithMessage("Last4 must be exactly 4 digits.");
            RuleFor(x => x.Expiry).NotEmpty().Matches(@"^(0[1-9]|1[0-2])\/\d{2}$").WithMessage("Expiry must be MM/AA.");
            RuleFor(x => x.CardType).NotEmpty().Must(BucketPciValidation.IsValidCardType)
                .WithMessage("CardType must be 'credito', 'debito', or 'voucher'.");
        });
    }
}

public sealed class UpdateBucketCommandValidator : AbstractValidator<UpdateBucketCommand>
{
    public UpdateBucketCommandValidator()
    {
        RuleFor(x => x.ExtraFields)
            .Must(BucketPciValidation.HasNoForbiddenPciFields)
            .WithMessage("Full card number (PAN) and CVV are forbidden by PCI policy.");

        RuleFor(x => x.Nickname)
            .NotEmpty()
            .MaximumLength(60);

        RuleFor(x => x.Goal)
            .GreaterThanOrEqualTo(0m)
            .When(x => x.Goal.HasValue);

        RuleFor(x => x.Last4)
            .Matches(@"^\d{4}$")
            .When(x => !string.IsNullOrWhiteSpace(x.Last4))
            .WithMessage("Last4 must be exactly 4 digits.");

        RuleFor(x => x.Expiry)
            .Matches(@"^(0[1-9]|1[0-2])\/\d{2}$")
            .When(x => !string.IsNullOrWhiteSpace(x.Expiry))
            .WithMessage("Expiry must be MM/AA.");

        RuleFor(x => x.CardType)
            .Must(BucketPciValidation.IsValidCardType)
            .When(x => !string.IsNullOrWhiteSpace(x.CardType))
            .WithMessage("CardType must be 'credito', 'debito', or 'voucher'.");
    }
}
