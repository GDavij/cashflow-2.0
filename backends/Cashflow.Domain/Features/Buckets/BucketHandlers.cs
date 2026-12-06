using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Abstractions.RequestPipeline;
using Cashflow.Domain.Entities;
using Cashflow.Domain.Enums;
using Cashflow.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace Cashflow.Domain.Features.Buckets;

internal static class BucketMapper
{
    public static BucketKind ParseKind(string kind) => kind.ToLowerInvariant() switch
    {
        "card" => BucketKind.Card,
        "cash" => BucketKind.Cash,
        _ => BucketKind.Other
    };

    public static string FormatKind(BucketKind kind) => kind switch
    {
        BucketKind.Card => "card",
        BucketKind.Cash => "cash",
        _ => "other"
    };

    public static CardType? ParseCardType(string? cardType) => cardType?.ToLowerInvariant() switch
    {
        "credito" => CardType.Credito,
        "debito" => CardType.Debito,
        "voucher" => CardType.Voucher,
        _ => null
    };

    public static string? FormatCardType(CardType? cardType) => cardType switch
    {
        CardType.Credito => "credito",
        CardType.Debito => "debito",
        CardType.Voucher => "voucher",
        _ => null
    };

    public static double? ComputeProgress(decimal balance, decimal? goal)
    {
        if (!goal.HasValue || goal.Value <= 0m)
        {
            return null;
        }

        var pct = (double)(balance / goal.Value) * 100.0;
        return Math.Round(Math.Clamp(pct, 0.0, 100.0), 2);
    }

    public static BucketSummary ToSummary(Bucket bucket, int totalTransactions) => new(
        bucket.Id,
        FormatKind(bucket.Kind),
        bucket.Nickname,
        bucket.Balance,
        bucket.Goal,
        ComputeProgress(bucket.Balance, bucket.Goal),
        bucket.Active,
        bucket.CardBrand,
        bucket.CardLast4,
        bucket.CardExpiry,
        FormatCardType(bucket.CardType),
        totalTransactions);
}

public sealed class ListBucketsHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<IReadOnlyList<BucketSummary>> HandleAsync(CancellationToken cancellationToken)
    {
        var rows = await dbContext.Buckets
            .AsNoTracking()
            .Where(b => b.OwnerId == authenticatedUser.Id && !b.Deleted)
            .OrderByDescending(b => b.Active)
            .ThenBy(b => b.Nickname)
            .Select(b => new
            {
                Bucket = b,
                TxCount = b.Transactions.Count(t => !t.Deleted && t.Active)
            })
            .ToListAsync(cancellationToken);

        return rows.Select(r => BucketMapper.ToSummary(r.Bucket, r.TxCount)).ToList();
    }
}

public sealed class GetBucketByIdHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<BucketSummary> HandleAsync(long id, CancellationToken cancellationToken)
    {
        var row = await dbContext.Buckets
            .AsNoTracking()
            .Where(b => b.Id == id && b.OwnerId == authenticatedUser.Id && !b.Deleted)
            .Select(b => new
            {
                Bucket = b,
                TxCount = b.Transactions.Count(t => !t.Deleted && t.Active)
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (row is null)
        {
            throw new EntityNotFoundException<Bucket>();
        }

        return BucketMapper.ToSummary(row.Bucket, row.TxCount);
    }
}

public sealed class CreateBucketHandler(
    ICashflowDbContext dbContext)
{
    public async Task<BucketSummary> HandleAsync(CreateBucketCommand command, CancellationToken cancellationToken)
    {
        var kind = BucketMapper.ParseKind(command.Kind);
        var cardType = BucketMapper.ParseCardType(command.CardType);

        var bucket = Bucket.Create(
            kind,
            command.Nickname,
            command.Goal,
            command.Brand,
            command.Last4,
            command.Expiry,
            cardType);

        dbContext.Buckets.Add(bucket);
        await dbContext.SaveChangesAsync(cancellationToken);

        return BucketMapper.ToSummary(bucket, 0);
    }
}

public sealed class UpdateBucketHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<BucketSummary> HandleAsync(long id, UpdateBucketCommand command, CancellationToken cancellationToken)
    {
        var bucket = await dbContext.Buckets
            .FirstOrDefaultAsync(b => b.Id == id && b.OwnerId == authenticatedUser.Id && !b.Deleted, cancellationToken);

        if (bucket is null)
        {
            throw new EntityNotFoundException<Bucket>();
        }

        bucket.UpdateMetadata(
            command.Nickname,
            command.Goal,
            command.Active,
            command.Brand ?? bucket.CardBrand,
            command.Last4 ?? bucket.CardLast4,
            command.Expiry ?? bucket.CardExpiry,
            command.CardType is not null ? BucketMapper.ParseCardType(command.CardType) : bucket.CardType);

        await dbContext.SaveChangesAsync(cancellationToken);

        var txCount = await dbContext.Transactions
            .CountAsync(t => t.BucketId == id && !t.Deleted && t.Active, cancellationToken);

        return BucketMapper.ToSummary(bucket, txCount);
    }
}

public sealed class DeleteBucketHandler(
    ICashflowDbContext dbContext,
    IAuthenticatedUser authenticatedUser)
{
    public async Task<long> HandleAsync(long id, CancellationToken cancellationToken)
    {
        var bucket = await dbContext.Buckets
            .FirstOrDefaultAsync(b => b.Id == id && b.OwnerId == authenticatedUser.Id && !b.Deleted, cancellationToken);

        if (bucket is null)
        {
            throw new EntityNotFoundException<Bucket>();
        }

        bucket.Delete();
        await dbContext.SaveChangesAsync(cancellationToken);
        return bucket.Id;
    }
}
