using System.Security.Claims;
using IntelliGuard.API.Data;
using IntelliGuard.API.Models;
using Microsoft.EntityFrameworkCore;

namespace IntelliGuard.API.Endpoints;

public static class InvoiceEndpoints
{
    public static void MapInvoiceEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/invoices").WithTags("Invoices").RequireAuthorization();

        // GET /api/invoices - List all invoices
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
        .WithName("GetAllInvoices")
        .WithOpenApi();

        // GET /api/invoices/{id} - Get invoice by ID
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
                ProcessedBy = invoice.User != null ? invoice.User.FullName : null
            });
        })
        .WithName("GetInvoiceById")
        .WithOpenApi();

        // POST /api/invoices - Create new invoice (from AI OCR service)
        group.MapPost("/", async (CreateInvoiceRequest request, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            // Extract userId from JWT token if available to track who uploaded it
            var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier);
            int? userId = null;
            if (userIdClaim != null && int.TryParse(userIdClaim.Value, out var parsedId))
            {
                userId = parsedId;
            }

            var invoice = new Invoice
            {
                ImageUrl = request.ImageUrl,
                EnterpriseName = request.EnterpriseName,
                TotalAmount = request.TotalAmount,
                ProcessedDate = DateTime.UtcNow,
                IsVerified = false,
                UserId = userId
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
                invoice.IsVerified
            });
        })
        .WithName("CreateInvoice")
        .WithOpenApi();

        // PUT /api/invoices/{id}/verify - Mark an invoice as verified
        group.MapPut("/{id}/verify", async (int id, ApplicationDbContext db, ClaimsPrincipal user) =>
        {
            var invoice = await db.Invoices.FindAsync(id);

            if (invoice == null)
                return Results.NotFound(new { message = "Invoice not found" });

            if (invoice.IsVerified)
                return Results.BadRequest(new { message = "Invoice is already verified" });

            // Update user to the person verifying it
            var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier);
            if (userIdClaim != null && int.TryParse(userIdClaim.Value, out var parsedId))
            {
                invoice.UserId = parsedId;
            }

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
        .WithOpenApi();

        // DELETE /api/invoices/{id} - Delete an invoice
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
        .WithOpenApi();
    }
}

public record CreateInvoiceRequest(
    string? EnterpriseName,
    decimal? TotalAmount,
    string? ImageUrl
);
