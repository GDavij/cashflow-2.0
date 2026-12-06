using Cashflow.Core;
using Cashflow.Domain.Abstractions.RequestPipeline;

namespace Cashflow.Integration.Tests;

internal sealed class TestUser : IAuthenticatedUser
{
    public long Id => 1;
    public string Email { get; init; } = "test-user@example.invalid";
    public Roles Role { get; init; } = Roles.User;
    public Guid TraceIdentifier { get; private set; } = Guid.Empty;
    public string? IpAddress { get; init; }
    public string? UserAgent { get; init; }

    public void BindMessageTrace(Guid TraceId, long UserId) => TraceIdentifier = TraceId;
}
