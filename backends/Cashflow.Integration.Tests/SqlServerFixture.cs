using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using DotNet.Testcontainers.Builders;
using Testcontainers.MsSql;

namespace Cashflow.Integration.Tests;

public sealed class SqlServerFixture : IAsyncLifetime
{
    private readonly MsSqlContainer _container = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-CU27-ubuntu-22.04")
        .WithWaitStrategy(Wait.ForUnixContainer().UntilMessageIsLogged("SQL Server is now ready for client connections"))
        .Build();

    public string ConnectionString { get; private set; } = string.Empty;

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        var builder = new SqlConnectionStringBuilder(_container.GetConnectionString())
        {
            InitialCatalog = "Cashflow",
            TrustServerCertificate = true,
        };
        ConnectionString = builder.ConnectionString;

        await WaitUntilLoginWorksAsync();
        await ApplyUpMigrationsAsync();
    }

    public async Task DisposeAsync() => await _container.DisposeAsync();

    private async Task WaitUntilLoginWorksAsync()
    {
        var deadline = DateTime.UtcNow.AddSeconds(90);
        while (true)
        {
            try
            {
                await using var connection = new SqlConnection(_container.GetConnectionString());
                await connection.OpenAsync();
                return;
            }
            catch (SqlException) when (DateTime.UtcNow < deadline)
            {
                await Task.Delay(1000);
            }
        }
    }

    private async Task ApplyUpMigrationsAsync()
    {
        var files = Directory
            .GetFiles(Path.Combine(AppContext.BaseDirectory, "migrations"), "*.up.sql", SearchOption.AllDirectories)
            .OrderBy(path => path, StringComparer.Ordinal);

        await using var connection = new SqlConnection(_container.GetConnectionString());
        await connection.OpenAsync();

        foreach (var file in files)
        {
            var script = await File.ReadAllTextAsync(file);
            foreach (var batch in Regex.Split(script, @"^\s*GO\s*$", RegexOptions.Multiline | RegexOptions.IgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(batch))
                {
                    continue;
                }

                await using var command = new SqlCommand(batch, connection) { CommandTimeout = 120 };
                await command.ExecuteNonQueryAsync();
            }
        }
    }

    public async Task<T> ScalarAsync<T>(string sql)
    {
        await using var connection = new SqlConnection(ConnectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection);
        return (T)Convert.ChangeType((await command.ExecuteScalarAsync())!, typeof(T));
    }
}
