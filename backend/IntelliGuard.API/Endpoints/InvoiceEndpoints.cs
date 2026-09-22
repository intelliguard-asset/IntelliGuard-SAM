using System.Security.Claims;
using IntelliGuard.API.Data;
using IntelliGuard.API.Extensions;
using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class InvoiceEndpoints
{
    public static void MapInvoiceEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/invoices")
            .WithTags("Invoices")
            .RequireAuthorization();

        group.MapGet("/", async (ApplicationDbContext db) =>
        {
            var invoices = await db.Invoices
                .Include(i => i.User)
                .OrderByDescending(i => i.ProcessedDate)
                .Select(i => new
                {
                    i.InvoiceId,
                    i.EnterpriseName,
                    i.TotalAmount,
                    i.ImageUrl,
                    i.ProcessedDate,
                    i.IsVerified,
                    ProcessedBy = i.User != null ? i.User.FullName : null
                })
                .ToListAsync();

            return Results.Ok(invoices);
        })
        .WithName("GetAllInvoices");

        group.MapGet("/{id}", async (int id, ApplicationDbContext db) =>
        {
            var invoice = await db.Invoices
                .Include(i => i.User)
                .FirstOrDefaultAsync(i => i.InvoiceId == id);

            if (invoice == null)
                return Results.NotFound(new { message = "Invoice not found" });

            return Results.Ok(new
            {
                invoice.InvoiceId,
                invoice.EnterpriseName,
                invoice.TotalAmount,
                invoice.ImageUrl,
                invoice.ProcessedDate,
                invoice.IsVerified,
                invoice.UserId,
                ProcessedBy = invoice.User != null ? invoice.User.FullName : null
            });
        })
        .WithName("GetInvoiceById");

        group.MapPost("/", async (CreateInvoiceRequest request, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var invoice = new Invoice
            {
                ImageUrl = request.ImageUrl,
                EnterpriseName = request.EnterpriseName,
                TotalAmount = request.TotalAmount,
                ProcessedDate = DateTime.UtcNow,
                IsVerified = false,
                UserId = user.GetUserId()
            };

            db.Invoices.Add(invoice);
            await db.SaveChangesAsync();

            return Results.Created($"/api/invoices/{invoice.InvoiceId}", new
            {
                invoice.InvoiceId,
                invoice.EnterpriseName,
                invoice.TotalAmount,
                invoice.ImageUrl,
                invoice.ProcessedDate,
                invoice.IsVerified,
                invoice.UserId
            });
        })
        .WithName("CreateInvoice");

        group.MapPut("/{id}/verify", async (int id, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var invoice = await db.Invoices.FindAsync(id);

            if (invoice == null)
                return Results.NotFound(new { message = "Invoice not found" });

            if (invoice.IsVerified)
                return Results.BadRequest(new { message = "Invoice is already verified" });

            var userId = user.GetUserId();
            if (userId.HasValue)
                invoice.UserId = userId;

            invoice.IsVerified = true;
            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                message = "Invoice verified successfully",
                invoice.InvoiceId,
                invoice.EnterpriseName,
                invoice.TotalAmount,
                invoice.IsVerified
            });
        })
        .WithName("VerifyInvoice")
        .RequireAuthorization("Admin");

        group.MapDelete("/{id}", async (int id, ApplicationDbContext db) =>
        {
            var invoice = await db.Invoices.FindAsync(id);

            if (invoice == null)
                return Results.NotFound(new { message = "Invoice not found" });

            db.Invoices.Remove(invoice);
            await db.SaveChangesAsync();

            return Results.NoContent();
        })
        .WithName("DeleteInvoice")
        .RequireAuthorization("Admin");
    }
}

public record CreateInvoiceRequest(
    string? EnterpriseName,
    decimal? TotalAmount,
    string? ImageUrl
);
