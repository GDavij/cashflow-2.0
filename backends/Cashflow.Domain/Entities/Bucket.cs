using Cashflow.Core;
using Cashflow.Domain.Enums;

namespace Cashflow.Domain.Entities;

/// <summary>
/// Financial bucket aggregate (card, cash, or other).
/// PCI rule: stores only nickname, brand, last 4 digits, expiry (MM/YY), and card type — never full PAN or CVV.
/// </summary>
public sealed class Bucket : OwnableEntity<Bucket>
{
    public BucketKind Kind { get; private set; }
    public string Nickname { get; private set; } = string.Empty;
    public decimal Balance { get; private set; }
    public decimal? Goal { get; private set; }
    public string? CardBrand { get; private set; }
    public string? CardLast4 { get; private set; }
    public string? CardExpiry { get; private set; }
    public CardType? CardType { get; private set; }

    public ICollection<Category> Categories { get; init; } = new List<Category>();
    public ICollection<Transaction> Transactions { get; init; } = new List<Transaction>();

    private Bucket()
    { }

    public static Bucket Create(
        BucketKind kind,
        string nickname,
        decimal? goal = null,
        string? cardBrand = null,
        string? cardLast4 = null,
        string? cardExpiry = null,
        CardType? cardType = null)
    {
        return new Bucket
        {
            Kind = kind,
            Nickname = nickname.Trim(),
            Balance = 0m,
            Goal = goal,
            CardBrand = kind == BucketKind.Card ? cardBrand?.Trim() : null,
            CardLast4 = kind == BucketKind.Card ? cardLast4?.Trim() : null,
            CardExpiry = kind == BucketKind.Card ? cardExpiry?.Trim() : null,
            CardType = kind == BucketKind.Card ? cardType : null,
        };
    }

    public void UpdateMetadata(
        string nickname,
        decimal? goal,
        bool active,
        string? cardBrand = null,
        string? cardLast4 = null,
        string? cardExpiry = null,
        CardType? cardType = null)
    {
        Nickname = nickname.Trim();
        Goal = goal;

        if (active)
        {
            Activate();
        }
        else
        {
            Deactivate();
        }

        if (Kind == BucketKind.Card)
        {
            CardBrand = cardBrand?.Trim();
            CardLast4 = cardLast4?.Trim();
            CardExpiry = cardExpiry?.Trim();
            CardType = cardType;
        }
        else
        {
            CardBrand = null;
            CardLast4 = null;
            CardExpiry = null;
            CardType = null;
        }
    }

    public void ApplyOperation(decimal amount, BucketOperation operation, TransactionDirection direction)
    {
        if (amount <= 0m)
        {
            throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be greater than zero.");
        }

        Balance = operation switch
        {
            BucketOperation.Add => Balance + amount,
            BucketOperation.Remove => Balance - amount,
            BucketOperation.Set => amount,
            _ => throw new ArgumentOutOfRangeException(nameof(operation), operation, "Unsupported bucket operation.")
        };
    }

    public void RecalculateBalance(IEnumerable<Transaction> activeTransactions)
    {
        var balance = 0m;
        foreach (var tx in activeTransactions.OrderBy(t => t.DoneAt).ThenBy(t => t.Id))
        {
            balance = tx.Operation switch
            {
                BucketOperation.Add => balance + tx.Value,
                BucketOperation.Remove => balance - tx.Value,
                BucketOperation.Set => tx.Value,
                _ => balance
            };
        }

        Balance = balance;
    }
}
