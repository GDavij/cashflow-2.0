using Cashflow.Domain.Features.Buckets;
using Cashflow.Domain.Features.FinancialBoundaries;
using Cashflow.Domain.Features.FinancialDistribution.CreateBankAccount;
using Cashflow.Domain.Features.FinancialDistribution.DeleteBankAccount;
using Cashflow.Domain.Features.FinancialDistribution.GetBankAccount;
using Cashflow.Domain.Features.FinancialDistribution.ListAccountTypes;
using Cashflow.Domain.Features.FinancialDistribution.ListBankAccounts;
using Cashflow.Domain.Features.FinancialDistribution.UpdateBankAccount;
using Cashflow.Domain.Features.TransactionControl;
using Cashflow.Domain.Features.TransactionControl.EndpointHandlers.ListTransactionTypes;
using Cashflow.Domain.Features.TransactionControl.EventHandlers;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace Cashflow.Domain;

public static class DependencyInjection
{
    public static IServiceCollection AddDomain(this IServiceCollection services)
    {
        services.AddScoped<CreateCategoryHandler>();
        services.AddScoped<DeleteCategoryHandler>();
        services.AddScoped<GetCategoryHandler>();
        services.AddScoped<ListCategoriesHandler>();
        services.AddScoped<UpdateCategoryHandler>();

        services.AddScoped<CreateBankAccountHandler>();
        services.AddScoped<UpdateBankAccountHandler>();
        services.AddScoped<DeleteBankAccountHandler>();
        services.AddScoped<ListBankAccountsHandler>();
        services.AddScoped<GetBankAccountHandler>();

        services.AddScoped<ListAccountTypesHandler>();

        services.AddScoped<ListTransactionTypesHandler>();
        services.AddScoped<ListTransactionsHandler>();
        services.AddScoped<CreateTransactionHandler>();
        services.AddScoped<AssignTransactionCategoryHandler>();
        services.AddScoped<DeleteTransactionHandler>();

        services.AddScoped<ListBucketsHandler>();
        services.AddScoped<GetBucketByIdHandler>();
        services.AddScoped<CreateBucketHandler>();
        services.AddScoped<UpdateBucketHandler>();
        services.AddScoped<DeleteBucketHandler>();

        //Event Handlers
        services.AddScoped<AlterTransactionRegisteredEventHandler>();
        
        return services;
    }

    public static IServiceCollection AddValidation(this IServiceCollection services)
    {
        //Is possible to decouple this in future using Assembly markers.
        services.AddScoped<CreateCategoryRequestValidator>();
        services.AddScoped<UpdateCategoryRequestValidator>();

        services.AddScoped<CreateBankAccountRequestValidator>();
        services.AddScoped<UpdateBankAccountRequestValidator>();
        services.AddScoped<ListBankAccountsRequestValidator>();
        services.AddScoped<CreateBucketCommandValidator>();
        services.AddScoped<UpdateBucketCommandValidator>();
        services.AddScoped<CreateTransactionCommandValidator>();
        
        return services;
    }
}