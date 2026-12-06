using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Entities;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.MsSql;

namespace Cashflow.Integration.Tests;

public sealed class SqlServerApiFixture : IAsyncLifetime
{
    private const string SqlServer2022Image =
        "mcr.microsoft.com/mssql/server:2022-CU16-ubuntu-22.04@sha256:45a1a9d13ca5574cf8e0fe4ae73ab77248b66d9c3132ac9658fb6c16dd72a8af";

    private readonly MsSqlContainer _container = new MsSqlBuilder(SqlServer2022Image).Build();
    private WebApplicationFactory<Program>? _factory;

    public HttpClient Client { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        var builder = new SqlConnectionStringBuilder(_container.GetConnectionString())
        {
            InitialCatalog = "CASHFLOW"
        };
        var connectionString = builder.ConnectionString;

        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(webBuilder =>
        {
            webBuilder.UseEnvironment("Testing");
            webBuilder.ConfigureAppConfiguration((_, config) =>
            {
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["ConnectionStrings:DefaultConnection"] = connectionString
                });
            });
        });

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ICashflowDbContext>();
            if (db is DbContext efContext)
            {
                await efContext.Database.EnsureCreatedAsync();
                await SeedReferenceDataAsync(efContext);
            }
        }

        Client = _factory.CreateClient();
    }

    private static async Task SeedReferenceDataAsync(DbContext efContext)
    {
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
                VALUES (1, 1, 1, 0, SYSUTCDATETIME(), 'Mock@email.com', 'integration-test-only', 'mockuser', '1995-01-01', 2);
                SET IDENTITY_INSERT Users OFF;
            END
            """);
    }

    public async Task DisposeAsync()
    {
        Client?.Dispose();
        if (_factory is not null)
        {
            await _factory.DisposeAsync();
        }
        await _container.DisposeAsync();
    }
}
