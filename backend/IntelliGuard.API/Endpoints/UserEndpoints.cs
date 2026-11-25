using System.Text.Json;
using System.Text.RegularExpressions;
using IntelliGuard.API.Data;
using IntelliGuard.API.Extensions;
using IntelliGuard.API.Models;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace IntelliGuard.API.Endpoints;

public static class UserEndpoints
{
    public static void MapUserEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/users")
            .WithTags("Users")
            .RequireAuthorization();

        group.MapGet("/", async (ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var users = await db.Users
                .OrderBy(u => u.FullName)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Email,
                    u.Role,
                    u.Department,
                    u.Location
                })
                .ToListAsync(cancellationToken);

            return Results.Ok(users);
        })
        .WithName("GetUsers");

        group.MapGet("/{id:int}", async (int id, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var user = await db.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.UserId == id, cancellationToken);

            return user == null
                ? Results.NotFound(new { message = "User not found" })
                : Results.Ok(ToUserResponse(user));
        })
        .WithName("GetUserById");

        group.MapPost("/", async (CreateUserRequest request, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            if (string.IsNullOrWhiteSpace(request.FullName))
                return Results.BadRequest(new { message = "Full name is required" });

            var fullName = request.FullName.Trim();
            var email = EndpointHelpers.BlankToNull(request.Email);

            if (email != null && await db.Users.AnyAsync(u => u.Email == email, cancellationToken))
                return Results.Conflict(new { message = "An employee with this email already exists" });

            var username = await ResolveUniqueUsernameAsync(db, request.Username, email, fullName, cancellationToken);
            if (username == null)
                return Results.Conflict(new { message = "Username already exists" });

            var passwordHash = BCrypt.Net.BCrypt.HashPassword(
                string.IsNullOrWhiteSpace(request.Password) ? Guid.NewGuid().ToString("N") : request.Password);

            var user = new User
            {
                FullName = fullName,
                Username = username,
                PasswordHash = passwordHash,
                Role = EndpointHelpers.BlankToNull(request.Role) ?? "Staff",
                Email = email,
                Department = EndpointHelpers.BlankToNull(request.Department),
                Location = EndpointHelpers.BlankToNull(request.Location)
            };

            db.Users.Add(user);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Results.Conflict(new { message = "An employee with this email or username already exists" });
            }

            return Results.Created($"/api/users/{user.UserId}", ToUserResponse(user));
        })
        .WithName("CreateUser")
        .RequireAuthorization("Admin");

        group.MapPut("/{id:int}", async (
            int id,
            JsonElement rawPayload,
            IOptions<JsonOptions> jsonOptions,
            ApplicationDbContext db,
            CancellationToken cancellationToken) =>
        {
            var request = rawPayload.Deserialize<UpdateUserRequest>(jsonOptions.Value.SerializerOptions)
                ?? throw new JsonException();

            var user = await db.Users.FindAsync([id], cancellationToken);
            if (user == null)
                return Results.NotFound(new { message = "User not found" });

            if (EndpointHelpers.HasProperty(rawPayload, "fullName"))
            {
                if (string.IsNullOrWhiteSpace(request.FullName))
                    return Results.BadRequest(new { message = "Full name is required" });
                user.FullName = request.FullName.Trim();
            }

            if (EndpointHelpers.HasProperty(rawPayload, "email"))
            {
                var email = EndpointHelpers.BlankToNull(request.Email);
                if (email != null && await db.Users.AnyAsync(u => u.Email == email && u.UserId != id, cancellationToken))
                    return Results.Conflict(new { message = "An employee with this email already exists" });
                user.Email = email;
            }

            if (EndpointHelpers.HasProperty(rawPayload, "role"))
                user.Role = EndpointHelpers.BlankToNull(request.Role) ?? "Staff";

            if (EndpointHelpers.HasProperty(rawPayload, "department"))
                user.Department = EndpointHelpers.BlankToNull(request.Department);

            if (EndpointHelpers.HasProperty(rawPayload, "location"))
                user.Location = EndpointHelpers.BlankToNull(request.Location);

            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Results.Conflict(new { message = "An employee with this email already exists" });
            }

            return Results.Ok(ToUserResponse(user));
        })
        .WithName("UpdateUser")
        .RequireAuthorization("Admin");

        group.MapDelete("/{id:int}", async (int id, ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var user = await db.Users.FindAsync([id], cancellationToken);
            if (user == null)
                return Results.NotFound(new { message = "User not found" });

            db.Users.Remove(user);
            await db.SaveChangesAsync(cancellationToken);
            return Results.NoContent();
        })
        .WithName("DeleteUser")
        .RequireAuthorization("Admin");
    }

    private static object ToUserResponse(User user) => new
    {
        user.UserId,
        user.FullName,
        user.Email,
        user.Role,
        user.Department,
        user.Location
    };

    private static async Task<string?> ResolveUniqueUsernameAsync(
        ApplicationDbContext db,
        string? requestedUsername,
        string? email,
        string fullName,
        CancellationToken cancellationToken)
    {
        var explicitUsername = EndpointHelpers.BlankToNull(requestedUsername);
        if (explicitUsername != null)
        {
            return await db.Users.AnyAsync(u => u.Username == explicitUsername, cancellationToken)
                ? null
                : explicitUsername;
        }

        var seed = email != null ? email.Split('@')[0] : fullName;
        var baseName = Regex.Replace(seed.ToLowerInvariant(), @"[^a-z0-9]+", "_").Trim('_');
        if (string.IsNullOrEmpty(baseName))
            baseName = "user";

        if (!await db.Users.AnyAsync(u => u.Username == baseName, cancellationToken))
            return baseName;

        for (var i = 0; i < 5; i++)
        {
            var candidate = $"{baseName}_{Guid.NewGuid().ToString("N")[..6]}";
            if (!await db.Users.AnyAsync(u => u.Username == candidate, cancellationToken))
                return candidate;
        }

        return $"{baseName}_{Guid.NewGuid():N}";
    }
}

public record CreateUserRequest(
    string FullName,
    string? Email,
    string? Role,
    string? Department,
    string? Location,
    string? Username,
    string? Password
);

public record UpdateUserRequest(
    string? FullName,
    string? Email,
    string? Role,
    string? Department,
    string? Location
);
