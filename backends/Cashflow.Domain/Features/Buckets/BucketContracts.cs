using System.Text.Json;
using System.Text.Json.Serialization;

namespace Cashflow.Domain.Features.Buckets;

public sealed record BucketSummary(
    long Id,
    string Kind,
    string Nickname,
    decimal Balance,
    decimal? Goal,
    double? ProgressPercent,
    bool Active,
    string? Brand,
    string? Last4,
    string? Expiry,
    string? CardType,
    int TotalTransactions);

public sealed record CreateBucketCommand(
    string Kind,
    string Nickname,
    decimal? Goal,
    string? Brand,
    string? Last4,
    string? Expiry,
    string? CardType)
{
    [JsonExtensionData]
    public Dictionary<string, JsonElement>? ExtraFields { get; init; }
}

public sealed record UpdateBucketCommand(
    string Nickname,
    decimal? Goal,
    bool Active,
    string? Brand,
    string? Last4,
    string? Expiry,
    string? CardType)
{
    [JsonExtensionData]
    public Dictionary<string, JsonElement>? ExtraFields { get; init; }
}
