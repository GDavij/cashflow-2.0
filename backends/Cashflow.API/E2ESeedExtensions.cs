using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Entities;
using Cashflow.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Cashflow.API;

public static class E2ESeedExtensions
{
    public static async Task SeedE2EDatabaseAsync(this WebApplication app)
    {
        if (!app.Configuration.GetValue<bool>("E2E:SeedDatabase"))
        {
            return;
        }

        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ICashflowDbContext>();
        if (db is not DbContext efContext)
        {
            return;
        }

        await efContext.Database.EnsureCreatedAsync();

        await efContext.Database.ExecuteSqlRawAsync("""
            IF NOT EXISTS (SELECT 1 FROM Roles WHERE Id = 2)
            BEGIN
                SET IDENTITY_INSERT Roles ON;
                INSERT INTO Roles (Id, Role) VALUES (2, 'User');
                SET IDENTITY_INSERT Roles OFF;
            END
            IF NOT EXISTS (SELECT 1 FROM TransactionMethods WHERE Id = 1)
            BEGIN
                SET IDENTITY_INSERT TransactionMethods ON;
                INSERT INTO TransactionMethods (Id, Name) VALUES (1, 'Deposit'), (2, 'Withdrawl'), (3, 'Alter');
                SET IDENTITY_INSERT TransactionMethods OFF;
            END
            IF NOT EXISTS (SELECT 1 FROM Users WHERE Id = 1)
            BEGIN
                SET IDENTITY_INSERT Users ON;
                INSERT INTO Users (Id, OwnerId, Active, Deleted, CreatedAt, Email, Passphrase, Username, BirthDate, RoleId)
                VALUES (1, 1, 1, 0, SYSUTCDATETIME(), 'Mock@email.com', 'e2e-seed-only', 'mockuser', '1995-01-01', 2);
                SET IDENTITY_INSERT Users OFF;
            END
            """);

        await SeedInitialDataAsync(db);

        app.MapPost("/api/e2e/reset", async (ICashflowDbContext resetDb) =>
        {
            if (resetDb is DbContext resetEf)
            {
                await resetEf.Database.ExecuteSqlRawAsync("""
                    DELETE FROM Transactions;
                    DELETE FROM Categories;
                    DELETE FROM Buckets;
                    DBCC CHECKIDENT ('Transactions', RESEED, 0);
                    DBCC CHECKIDENT ('Categories', RESEED, 0);
                    DBCC CHECKIDENT ('Buckets', RESEED, 0);
                    """);
            }

            await SeedInitialDataAsync(resetDb);
            return Results.NoContent();
        });
    }

    private static async Task SeedInitialDataAsync(ICashflowDbContext db)
    {
        if (await db.Buckets.AnyAsync())
        {
            return;
        }

        var cardMain = Bucket.Create(
            BucketKind.Card,
            "Cartão Café Principal",
            goal: null,
            cardBrand: "Mastercard",
            cardLast4: "4821",
            cardExpiry: "08/29",
            cardType: CardType.Credito);

        var cardFood = Bucket.Create(
            BucketKind.Card,
            "Cartão Alimentação",
            goal: null,
            cardBrand: "Elo",
            cardLast4: "1094",
            cardExpiry: "11/28",
            cardType: CardType.Voucher);

        var reserve = Bucket.Create(
            BucketKind.Cash,
            "Dinheiro & Reserva calma",
            goal: 5000m);

        db.Buckets.AddRange(cardMain, cardFood, reserve);
        await db.SaveChangesAsync();

        var catIncome = new Category("Renda");

        var catHousing = new Category("Moradia");
        catHousing.UseMaximumMoneyInvestmentOf(2200m);

        var catFood = new Category("Alimentação");
        catFood.UseMaximumBudgetInvestmentOf(20);

        var catReserve = new Category("Reserva calma");
        catReserve.AssignToBucket(reserve.Id);
        catReserve.UseMaximumMoneyInvestmentOf(5000m);

        db.Categories.AddRange(catIncome, catHousing, catFood, catReserve);
        await db.SaveChangesAsync();

        var now = DateTime.UtcNow;
        var buckets = new[] { cardMain, cardFood, reserve };
        var categories = new long?[] { catIncome.Id, catHousing.Id, catFood.Id, catReserve.Id, null };

        for (var i = 1; i <= 28; i++)
        {
            var isIncome = i % 4 == 0;
            var bucket = buckets[i % buckets.Length];
            var tx = new Transaction(
                $"Lançamento #{i} - {(isIncome ? "Entrada" : "Compra")}",
                now.AddHours(-i),
                isIncome ? TransactionMethodType.Deposit : TransactionMethodType.Withdrawl,
                45m + (i * 12.5m));

            tx.ApplyToBucket(
                bucket,
                BucketOperation.Add,
                isIncome ? TransactionDirection.Income : TransactionDirection.Expense);
            tx.AssignCategory(categories[i % categories.Length]);
            db.Transactions.Add(tx);
        }

        cardMain.ApplyOperation(2450m, BucketOperation.Set, TransactionDirection.Income);
        cardFood.ApplyOperation(920m, BucketOperation.Set, TransactionDirection.Income);
        reserve.ApplyOperation(3200m, BucketOperation.Set, TransactionDirection.Income);

        await db.SaveChangesAsync();
    }
}
