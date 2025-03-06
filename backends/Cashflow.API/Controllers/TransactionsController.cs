using Cashflow.Domain.Features.TransactionControl.EndpointHandlers.ListTransactionTypes;
using Microsoft.AspNetCore.Mvc;

namespace Cashflow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TransactionsController : ControllerBase
{
    [HttpGet("types")]
    public async Task<IActionResult> ListTransactionTypes([FromServices] ListTransactionTypesHandler handler, CancellationToken cancellationToken)
    {
        return Ok(await handler.HandleAsync(cancellationToken));
    }
}