using Cashflow.Core.Models;
using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Abstractions.RequestPipeline;
using Cashflow.Domain.Entities;
using Cashflow.Domain.Enums;
using Cashflow.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace Cashflow.Domain.Features.TransactionControl;

internal static class TransactionMapper
{
    public static BucketOperation ParseOperation(string operation) => operation.ToLowerInvariant() switch
    {
        "add" => BucketOperation.Add,
        "remove" => BucketOperation.Remove,
        _ => BucketOperation.Set
    };

    public static string FormatOperation(BucketOperation operation) => operation switch
    {
        BucketOperation.Add => "add",
        BucketOperation.Remove => "remove",
        _ => "set"
    };

    public static TransactionDirection ParseDirection(string direction) => direction.ToLowerInvariant() switch
    {
        "income" => TransactionDirection.Income,
        _ => TransactionDirection.Expense
    };

    public static string FormatDirection(TransactionDirection direction) => direction switch
    {
        TransactionDirection.Income => "income",
        _ => "expense"
    };

    public static TransactionMethodType ToMethod(BucketOperation operation) => operation switch
    {
        BucketOperation.Add => TransactionMethodType.Deposit,
        BucketOperation.Remove => TransactionMethodType.Withdrawl,
        _ => TransactionMethodType.Alter
    };
}

public sealed class ListTransactionsHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<PaginatedList<TransactionSummary>> HandleAsync(
        ListTransactionsQuery query,
        CancellationToken cancellationToken)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var q = dbContext.Transactions
            .AsNoTracking()
            .Where(t => t.OwnerId == authenticatedUser.Id && !t.Deleted && t.Active);

        if (query.BucketId.HasValue)
        {
            q = q.Where(t => t.BucketId == query.BucketId.Value);
        }

        if (query.CategoryId.HasValue)
        {
            q = q.Where(t => t.CategoryId == query.CategoryId.Value);
        }

        if (query.Uncategorized == true)
        {
            q = q.Where(t => t.CategoryId == null);
        }

        if (!string.IsNullOrWhiteSpace(query.Direction))
        {
            var dir = TransactionMapper.ParseDirection(query.Direction);
            q = q.Where(t => t.Direction == dir);
        }

        var totalCount = await q.CountAsync(cancellationToken);
        var items = await q
            .OrderByDescending(t => t.DoneAt)
            .ThenByDescending(t => t.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TransactionSummary(
                t.Id,
                t.Description,
                t.Value,
                t.Direction == TransactionDirection.Income ? "income" : "expense",
                t.BucketId,
                t.Bucket != null ? t.Bucket.Nickname : null,
                t.Operation == BucketOperation.Add
                    ? "add"
                    : t.Operation == BucketOperation.Remove ? "remove" : "set",
                t.CategoryId,
                t.Category != null ? t.Category.Name : null,
                t.DoneAt))
            .ToListAsync(cancellationToken);

        return new PaginatedList<TransactionSummary>(items, totalCount, page, pageSize);
    }
}

public sealed class CreateTransactionHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<CreateTransactionResponse> HandleAsync(
        CreateTransactionCommand command,
        CancellationToken cancellationToken)
    {
        var bucket = await dbContext.Buckets
            .FirstOrDefaultAsync(
                b => b.Id == command.BucketId && b.OwnerId == authenticatedUser.Id && !b.Deleted,
                cancellationToken);

        if (bucket is null)
        {
            throw new EntityNotFoundException<Bucket>();
        }

        Category? category = null;
        if (command.CategoryId.HasValue)
        {
            category = await dbContext.Categories
                .FirstOrDefaultAsync(
                    c => c.Id == command.CategoryId.Value && c.OwnerId == authenticatedUser.Id && !c.Deleted,
                    cancellationToken);

            if (category is null)
            {
                throw new EntityNotFoundException<Category>();
            }
        }

        var operation = TransactionMapper.ParseOperation(command.Operation);
        var direction = TransactionMapper.ParseDirection(command.Direction);
        var doneAt = command.DoneAt ?? DateTime.UtcNow;

        var transaction = new Transaction(
            command.Description.Trim(),
            doneAt,
            TransactionMapper.ToMethod(operation),
            command.Amount);

        transaction.ApplyToBucket(bucket, operation, direction);
        transaction.AssignCategory(category?.Id);

        dbContext.Transactions.Add(transaction);
        await dbContext.SaveChangesAsync(cancellationToken);

        var summary = new TransactionSummary(
            transaction.Id,
            transaction.Description,
            transaction.Value,
            TransactionMapper.FormatDirection(direction),
            bucket.Id,
            bucket.Nickname,
            TransactionMapper.FormatOperation(operation),
            category?.Id,
            category?.Name,
            transaction.DoneAt);

        return new CreateTransactionResponse(summary, bucket.Balance);
    }
}

public sealed class AssignTransactionCategoryHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<TransactionSummary> HandleAsync(
        long id,
        AssignTransactionCategoryCommand command,
        CancellationToken cancellationToken)
    {
        var transaction = await dbContext.Transactions
            .Include(t => t.Bucket)
            .FirstOrDefaultAsync(
                t => t.Id == id && t.OwnerId == authenticatedUser.Id && !t.Deleted,
                cancellationToken);

        if (transaction is null)
        {
            throw new EntityNotFoundException<Transaction>();
        }

        Category? category = null;
        if (command.CategoryId.HasValue)
        {
            category = await dbContext.Categories
                .FirstOrDefaultAsync(
                    c => c.Id == command.CategoryId.Value && c.OwnerId == authenticatedUser.Id && !c.Deleted,
                    cancellationToken);

            if (category is null)
            {
                throw new EntityNotFoundException<Category>();
            }
        }

        transaction.AssignCategory(category?.Id);
        await dbContext.SaveChangesAsync(cancellationToken);

        return new TransactionSummary(
            transaction.Id,
            transaction.Description,
            transaction.Value,
            TransactionMapper.FormatDirection(transaction.Direction),
            transaction.BucketId,
            transaction.Bucket?.Nickname,
            TransactionMapper.FormatOperation(transaction.Operation),
            category?.Id,
            category?.Name,
            transaction.DoneAt);
    }
}

public sealed class DeleteTransactionHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<long> HandleAsync(long id, CancellationToken cancellationToken)
    {
        var transaction = await dbContext.Transactions
            .FirstOrDefaultAsync(
                t => t.Id == id && t.OwnerId == authenticatedUser.Id && !t.Deleted,
                cancellationToken);

        if (transaction is null)
        {
            throw new EntityNotFoundException<Transaction>();
        }

        transaction.Delete();

        if (transaction.BucketId.HasValue)
        {
            var bucket = await dbContext.Buckets
                .FirstOrDefaultAsync(
                    b => b.Id == transaction.BucketId.Value && b.OwnerId == authenticatedUser.Id && !b.Deleted,
                    cancellationToken);

            if (bucket is not null)
            {
                var remaining = await dbContext.Transactions
                    .Where(t => t.BucketId == bucket.Id && t.Id != transaction.Id && !t.Deleted && t.Active)
                    .ToListAsync(cancellationToken);

                bucket.RecalculateBalance(remaining);
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return transaction.Id;
    }
}
