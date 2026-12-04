using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using IntelliGuard.API.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace IntelliGuard.API.Extensions;

public static class AgentKeyHasher
{
    public static string Hash(string rawKey)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawKey));
        return Convert.ToHexStringLower(bytes);
    }
}

public sealed class AgentKeyAuthenticationHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    ApplicationDbContext db)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "AgentKey";
    public const string HeaderName = "X-Agent-Key";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(HeaderName, out var headerValues))
            return AuthenticateResult.NoResult();

        var rawKey = headerValues.ToString().Trim();
        if (string.IsNullOrEmpty(rawKey))
            return AuthenticateResult.Fail("Missing agent key");

        var tokenHash = AgentKeyHasher.Hash(rawKey);
        var agent = await db.WindowsAgents
            .AsNoTracking()
            .Where(a => a.TokenHash == tokenHash)
            .Select(a => new { a.AgentId, a.AssetId, a.IsRevoked })
            .FirstOrDefaultAsync(Context.RequestAborted);

        if (agent is null || agent.IsRevoked)
            return AuthenticateResult.Fail("Invalid or revoked agent key");

        var claims = new[]
        {
            new Claim("agent_id", agent.AgentId.ToString()),
            new Claim("asset_id", agent.AssetId.ToString())
        };

        var identity = new ClaimsIdentity(claims, SchemeName);
        var principal = new ClaimsPrincipal(identity);
        return AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName));
    }
}
