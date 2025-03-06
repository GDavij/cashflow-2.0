using Cashflow.Domain.Abstractions.DataAccess;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Cashflow.Domain.Features.TransactionControl.EndpointHandlers.ListTransactionTypes;

public class ListTransactionTypesHandler
{
    private readonly ILogger<ListTransactionTypesHandler> _logger;
    private readonly ICashflowDbContext _dbContext;

    public ListTransactionTypesHandler(ICashflowDbContext dbContext, ILogger<ListTransactionTypesHandler> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public record Response(short Id, string Name);
    
    public Task<List<Response>> HandleAsync(CancellationToken cancellationToken)
    {
        _logger.LogInformation("Listing Transaction Types.");
        return _dbContext.TransactionMethods.Select(method => new Response(method.Id, method.Name)).ToListAsync(cancellationToken);
    }
}