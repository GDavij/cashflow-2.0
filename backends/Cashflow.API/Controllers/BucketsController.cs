using Cashflow.Domain.Entities;
using Cashflow.Domain.Exceptions;
using Cashflow.Domain.Features.Buckets;
using FluentValidation.Results;
using Microsoft.AspNetCore.Mvc;

namespace Cashflow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BucketsController : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<BucketSummary>), 200)]
    public async Task<IActionResult> ListBuckets(
        [FromServices] ListBucketsHandler handler,
        CancellationToken cancellationToken)
    {
        return Ok(await handler.HandleAsync(cancellationToken));
    }

    [HttpGet("{id:long}")]
    [ProducesResponseType(typeof(BucketSummary), 200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetBucket(
        [FromRoute] long id,
        [FromServices] GetBucketByIdHandler handler,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await handler.HandleAsync(id, cancellationToken));
        }
        catch (EntityNotFoundException<Bucket>)
        {
            return NotFound();
        }
    }

    [HttpPost]
    [ProducesResponseType(typeof(BucketSummary), 201)]
    [ProducesResponseType(typeof(List<ValidationFailure>), 400)]
    public async Task<IActionResult> CreateBucket(
        [FromBody] CreateBucketCommand command,
        [FromServices] CreateBucketHandler handler,
        [FromServices] CreateBucketCommandValidator validator,
        CancellationToken cancellationToken)
    {
        var validation = await validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            return BadRequest(validation.Errors);
        }

        var created = await handler.HandleAsync(command, cancellationToken);
        return Created($"/api/buckets/{created.Id}", created);
    }

    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(BucketSummary), 200)]
    [ProducesResponseType(typeof(List<ValidationFailure>), 400)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> UpdateBucket(
        [FromRoute] long id,
        [FromBody] UpdateBucketCommand command,
        [FromServices] UpdateBucketHandler handler,
        [FromServices] UpdateBucketCommandValidator validator,
        CancellationToken cancellationToken)
    {
        var validation = await validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            return BadRequest(validation.Errors);
        }

        try
        {
            return Ok(await handler.HandleAsync(id, command, cancellationToken));
        }
        catch (EntityNotFoundException<Bucket>)
        {
            return NotFound();
        }
    }

    [HttpDelete("{id:long}")]
    [ProducesResponseType(202)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> DeleteBucket(
        [FromRoute] long id,
        [FromServices] DeleteBucketHandler handler,
        CancellationToken cancellationToken)
    {
        try
        {
            var deletedId = await handler.HandleAsync(id, cancellationToken);
            return Accepted(new { id = deletedId });
        }
        catch (EntityNotFoundException<Bucket>)
        {
            return NotFound();
        }
    }
}
