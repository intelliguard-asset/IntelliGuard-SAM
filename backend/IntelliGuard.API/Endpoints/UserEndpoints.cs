using IntelliGuard.API.Data;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class UserEndpoints
{
    public static void MapUserEndpoints(this WebApplication app)
    {
        app.MapGet("/api/users", async (ApplicationDbContext db, CancellationToken cancellationToken) =>
        {
            var users = await db.Users
                .OrderBy(u => u.FullName)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Department
                })
                .ToListAsync(cancellationToken);

            return Results.Ok(users);
        })
        .RequireAuthorization()
        .WithTags("Users")
        .WithName("GetUsers");
    }
}
