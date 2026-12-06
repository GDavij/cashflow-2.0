using FluentValidation;

namespace Cashflow.Domain.Features.TransactionControl;

public sealed class CreateTransactionCommandValidator : AbstractValidator<CreateTransactionCommand>
{
    public CreateTransactionCommandValidator()
    {
        RuleFor(x => x.BucketId).GreaterThan(0);
        RuleFor(x => x.Amount).GreaterThan(0m);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Operation)
            .NotEmpty()
            .Must(op => op.ToLowerInvariant() is "add" or "remove" or "set")
            .WithMessage("Operation must be 'add', 'remove', or 'set'.");
        RuleFor(x => x.Direction)
            .NotEmpty()
            .Must(dir => dir.ToLowerInvariant() is "income" or "expense")
            .WithMessage("Direction must be 'income' or 'expense'.");
    }
}
