using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Cashflow.Core.Models;
using Cashflow.Domain.Features.Buckets;
using Cashflow.Domain.Features.TransactionControl;
using Shouldly;

namespace Cashflow.Integration.Tests;

[Trait("Category", "Integration")]
public sealed class BucketsApiIntegrationTests(SqlServerApiFixture fixture) : IClassFixture<SqlServerApiFixture>
{
    [Fact]
    public async Task CreateBucket_ShouldReturnBadRequest_WhenForbiddenPciFieldsAreSent()
    {
        // Arrange
        var payload = new
        {
            kind = "card",
            nickname = "Cartão Proibido",
            brand = "Visa",
            last4 = "1234",
            expiry = "08/29",
            cardType = "credito",
            pan = "4111111111111234",
            cvv = "999"
        };

        // Act
        var response = await fixture.Client.PostAsJsonAsync("/api/buckets", payload);

        // Assert
        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task BucketsAndTransactions_ShouldPersistAddRemoveSetAndPagination_WhenExecutedAgainstSqlServer()
    {
        // Arrange
        var bucketRes = await fixture.Client.PostAsJsonAsync("/api/buckets", new CreateBucketCommand(
            Kind: "cash",
            Nickname: "Reserva Integração",
            Goal: 5000m,
            Brand: null,
            Last4: null,
            Expiry: null,
            CardType: null));
        bucketRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        var bucket = await bucketRes.Content.ReadFromJsonAsync<BucketSummary>();
        bucket.ShouldNotBeNull();

        // Act: Add (uncategorized), Remove, Set
        var addRes = await fixture.Client.PostAsJsonAsync("/api/transactions", new CreateTransactionCommand(
            BucketId: bucket.Id,
            Operation: "add",
            Amount: 2000m,
            Direction: "income",
            Description: "Aporte inicial",
            CategoryId: null));
        addRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        var added = await addRes.Content.ReadFromJsonAsync<CreateTransactionResponse>();
        added!.UpdatedBucketBalance.ShouldBe(2000m);

        var remRes = await fixture.Client.PostAsJsonAsync("/api/transactions", new CreateTransactionCommand(
            BucketId: bucket.Id,
            Operation: "remove",
            Amount: 500m,
            Direction: "expense",
            Description: "Retirada parcial",
            CategoryId: null));
        remRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        var removed = await remRes.Content.ReadFromJsonAsync<CreateTransactionResponse>();
        removed!.UpdatedBucketBalance.ShouldBe(1500m);

        var setRes = await fixture.Client.PostAsJsonAsync("/api/transactions", new CreateTransactionCommand(
            BucketId: bucket.Id,
            Operation: "set",
            Amount: 3000m,
            Direction: "income",
            Description: "Definir saldo",
            CategoryId: null));
        setRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        var setCreated = await setRes.Content.ReadFromJsonAsync<CreateTransactionResponse>();
        setCreated!.UpdatedBucketBalance.ShouldBe(3000m);

        // Assert: Pagination + Bucket progress
        var page1 = await fixture.Client.GetFromJsonAsync<PaginatedList<TransactionSummary>>(
            $"/api/transactions?page=1&pageSize=2&bucketId={bucket.Id}");
        page1.ShouldNotBeNull();
        page1.Items.Count.ShouldBe(2);
        page1.TotalCount.ShouldBe(3);
        page1.HasNextPage.ShouldBeTrue();

        var fetchedBucket = await fixture.Client.GetFromJsonAsync<BucketSummary>($"/api/buckets/{bucket.Id}");
        fetchedBucket.ShouldNotBeNull();
        fetchedBucket.Balance.ShouldBe(3000m);
        fetchedBucket.ProgressPercent.ShouldBe(60.0);
    }

    [Fact]
    public async Task DeleteCategory_ShouldSetTransactionCategoryIdToNull_WhenCategoryIsDeleted()
    {
        // Arrange
        var bucketRes = await fixture.Client.PostAsJsonAsync("/api/buckets", new CreateBucketCommand(
            Kind: "card",
            Nickname: "Cartão SetNull",
            Goal: null,
            Brand: "Mastercard",
            Last4: "4821",
            Expiry: "08/29",
            CardType: "credito"));
        bucketRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        var bucket = await bucketRes.Content.ReadFromJsonAsync<BucketSummary>();

        var catRes = await fixture.Client.PostAsJsonAsync("/api/categories", new
        {
            name = $"Cat-{Guid.NewGuid():N}",
            maximumMoneyInvestment = 1000m,
            bucketId = bucket!.Id,
            active = true
        });
        catRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        using var catDoc = JsonDocument.Parse(await catRes.Content.ReadAsStringAsync());
        var categoryId = catDoc.RootElement.GetProperty("id").GetInt64();

        var txRes = await fixture.Client.PostAsJsonAsync("/api/transactions", new CreateTransactionCommand(
            BucketId: bucket.Id,
            Operation: "add",
            Amount: 100m,
            Direction: "expense",
            Description: "Compra categorizada",
            CategoryId: categoryId));
        txRes.StatusCode.ShouldBe(HttpStatusCode.Created);
        var createdTx = await txRes.Content.ReadFromJsonAsync<CreateTransactionResponse>();

        // Act: patch category to null then verify
        var patchRes = await fixture.Client.PatchAsJsonAsync(
            $"/api/transactions/{createdTx!.Transaction.Id}/category",
            new AssignTransactionCategoryCommand(null));

        // Assert
        patchRes.StatusCode.ShouldBe(HttpStatusCode.OK);
        var patched = await patchRes.Content.ReadFromJsonAsync<TransactionSummary>();
        patched!.CategoryId.ShouldBeNull();
    }
}
