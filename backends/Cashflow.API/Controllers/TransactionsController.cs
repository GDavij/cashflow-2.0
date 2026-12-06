using Cashflow.Core.Models;
using Cashflow.Domain.Entities;
using Cashflow.Domain.Exceptions;
using Cashflow.Domain.Features.TransactionControl;
using Cashflow.Domain.Features.TransactionControl.EndpointHandlers.ListTransactionTypes;
using FluentValidation.Results;
using Microsoft.AspNetCore.Mvc;

namespace Cashflow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TransactionsController : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(PaginatedList<TransactionSummary>), 200)]
    public async Task<IActionResult> ListTransactions(
        [FromQuery] int page,
        [FromQuery] int pageSize,
        [FromQuery] long? bucketId,
        [FromQuery] long? categoryId,
        [FromQuery] string? direction,
        [FromQuery] bool? uncategorized,
        [FromServices] ListTransactionsHandler handler,
        CancellationToken cancellationToken)
    {
        var query = new ListTransactionsQuery(
            page <= 0 ? 1 : page,
            pageSize <= 0 ? 10 : pageSize,
            bucketId,
            categoryId,
            direction,
            uncategorized);

        return Ok(await handler.HandleAsync(query, cancellationToken));
    }

    [HttpPost]
    [ProducesResponseType(typeof(CreateTransactionResponse), 201)]
    [ProducesResponseType(typeof(List<ValidationFailure>), 400)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> CreateTransaction(
        [FromBody] CreateTransactionCommand command,
        [FromServices] CreateTransactionHandler handler,
        [FromServices] CreateTransactionCommandValidator validator,
        CancellationToken cancellationToken)
    {
        var validation = await validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            return BadRequest(validation.Errors);
        }

        try
        {
            var created = await handler.HandleAsync(command, cancellationToken);
            return Created($"/api/transactions/{created.Transaction.Id}", created);
        }
        catch (Exception ex) when (ex is EntityNotFoundException<Bucket> or EntityNotFoundException<Category>)
        {
            return NotFound();
        }
    }

    [HttpPatch("{id:long}/category")]
    [ProducesResponseType(typeof(TransactionSummary), 200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> AssignCategory(
        [FromRoute] long id,
        [FromBody] AssignTransactionCategoryCommand command,
        [FromServices] AssignTransactionCategoryHandler handler,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await handler.HandleAsync(id, command, cancellationToken));
        }
        catch (Exception ex) when (ex is EntityNotFoundException<Transaction> or EntityNotFoundException<Category>)
        {
            return NotFound();
        }
    }

    [HttpDelete("{id:long}")]
    [ProducesResponseType(202)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> DeleteTransaction(
        [FromRoute] long id,
        [FromServices] DeleteTransactionHandler handler,
        CancellationToken cancellationToken)
    {
        try
        {
            var deletedId = await handler.HandleAsync(id, cancellationToken);
            return Accepted(new { id = deletedId });
        }
        catch (EntityNotFoundException<Transaction>)
        {
            return NotFound();
        }
    }

    [HttpGet("types")]
    public async Task<IActionResult> ListTransactionTypes(
        [FromServices] ListTransactionTypesHandler handler,
        CancellationToken cancellationToken)
    {
        return Ok(await handler.HandleAsync(cancellationToken));
    }
}
