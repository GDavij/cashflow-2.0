namespace Cashflow.Domain.Features.TransactionControl;

public sealed record TransactionSummary(
    long Id,
    string Description,
    decimal Amount,
    string Direction,
    long? BucketId,
    string? BucketNickname,
    string Operation,
    long? CategoryId,
    string? CategoryName,
    DateTime DoneAt);

public sealed record ListTransactionsQuery(
    int Page = 1,
    int PageSize = 10,
    long? BucketId = null,
    long? CategoryId = null,
    string? Direction = null,
    bool? Uncategorized = null);

public sealed record CreateTransactionCommand(
    long BucketId,
    string Operation,
    decimal Amount,
    string Direction,
    string Description,
    long? CategoryId = null,
    DateTime? DoneAt = null);

public sealed record CreateTransactionResponse(
    TransactionSummary Transaction,
    decimal UpdatedBucketBalance);

public sealed record AssignTransactionCategoryCommand(long? CategoryId);
