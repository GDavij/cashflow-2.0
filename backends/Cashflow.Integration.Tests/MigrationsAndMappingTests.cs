using Cashflow.Core;
using Cashflow.Domain.Abstractions.DataAccess;
using Cashflow.Domain.Abstractions.EventHandling;
using Cashflow.Domain.Abstractions.RequestPipeline;
using Cashflow.Domain.Events;
using Cashflow.Infrastructure.DataAccess;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Cashflow.Integration.Tests;

[Trait("Category", "Integration")]
public sealed class MigrationsAndMappingTests(SqlServerFixture sql) : IClassFixture<SqlServerFixture>
{
    [Fact]
    public async Task UpMigrations_CreateTheExpectedTables()
    {
        var tables = await sql.ScalarAsync<int>(
            "SELECT COUNT(*) FROM sys.tables WHERE name IN ('Roles','Users','RecurrencyTimes','Categories','Transactions','BankAccounts')");

        tables.Should().Be(6);
    }

    [Fact]
    public async Task SeedMigration_InsertsRolesAndRecurrencyTimes()
    {
        (await sql.ScalarAsync<int>("SELECT COUNT(*) FROM Roles")).Should().Be(2);
        (await sql.ScalarAsync<int>("SELECT COUNT(*) FROM RecurrencyTimes")).Should().Be(5);
    }

    [Fact]
    public async Task EfCoreMapping_ReadsTheSeededRolesFromTheRealSchema()
    {
        await using var provider = BuildProvider();
        await using var scope = provider.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ICashflowDbContext>();

        var roles = await context.Roles.AsNoTracking().OrderBy(r => r.Id).ToListAsync();

        roles.Select(r => r.Name).Should().Equal("Sudo", "User");
    }

    private ServiceProvider BuildProvider()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["ConnectionStrings:DefaultConnection"] = sql.ConnectionString })
            .Build();

        var services = new ServiceCollection();
        services.AddSingleton<IAuthenticatedUser>(new TestUser());
        services.AddSingleton<IEventMediator>(new NoOpMediator());
        services.AddDataAccess(configuration);
        return services.BuildServiceProvider();
    }

    private sealed class NoOpMediator : IEventMediator
    {
        public Task NotifyAsync<T>(T @event) where T : IEvent => Task.CompletedTask;
    }
}
