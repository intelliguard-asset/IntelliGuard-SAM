using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text.Json;
using IntelliGuard.API.Data;
using IntelliGuard.API.Extensions;
using IntelliGuard.API.Models;
using Microsoft.AspNetCore.Http.HttpResults;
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

        group.MapPost("/ocr", ScanInvoice)
            .WithName("ScanInvoice")
            .WithSummary("Scan an invoice image")
            .WithDescription("Forwards the image to the OCR service and returns the vendor, date, and total. Does not store an invoice.")
            .Produces<OcrResponse>(StatusCodes.Status200OK)
            .Produces<ApiMessage>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiMessage>(StatusCodes.Status502BadGateway)
            .Produces<ApiMessage>(StatusCodes.Status503ServiceUnavailable)
            .DisableAntiforgery();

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

    const int MaxInvoiceBytes = 10 * 1024 * 1024;

    static async Task<Results<Ok<OcrResponse>, BadRequest<ApiMessage>, JsonHttpResult<ApiMessage>>> ScanInvoice(
        IFormFile? image,
        IHttpClientFactory httpClientFactory,
        CancellationToken cancellationToken)
    {
        if (image is null || image.Length == 0)
            return TypedResults.BadRequest(new ApiMessage("Invoice image is required"));

        if (image.Length > MaxInvoiceBytes)
            return TypedResults.BadRequest(new ApiMessage("Invoice image must be 10 MB or smaller"));

        if (!MediaTypeHeaderValue.TryParse(image.ContentType, out var mediaType) ||
            mediaType.MediaType is null ||
            !mediaType.MediaType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
            return TypedResults.BadRequest(new ApiMessage("Uploaded file is not a valid image."));

        try
        {
            using var buffer = new MemoryStream();
            await image.CopyToAsync(buffer, cancellationToken);
            buffer.Position = 0;

            using var content = new MultipartFormDataContent();
            var fileContent = new StreamContent(buffer);
            fileContent.Headers.ContentType = mediaType;
            var fileName = Path.GetFileName(image.FileName);
            content.Add(fileContent, "image", string.IsNullOrWhiteSpace(fileName) ? "invoice" : fileName);

            var client = httpClientFactory.CreateClient("OcrService");
            using var response = await client.PostAsync("/ocr", content, cancellationToken);

            if (response.StatusCode == HttpStatusCode.OK)
            {
                var parsed = await response.Content.ReadFromJsonAsync<OcrResponse>(cancellationToken);
                if (parsed?.RawText is null)
                    return OcrFailure(StatusCodes.Status502BadGateway, "OCR processing failed");

                return TypedResults.Ok(parsed);
            }

            if (response.StatusCode == HttpStatusCode.BadRequest)
                return TypedResults.BadRequest(new ApiMessage("Uploaded file is not a valid image."));

            if (response.StatusCode == HttpStatusCode.RequestEntityTooLarge)
                return OcrFailure(StatusCodes.Status413PayloadTooLarge, "Invoice image exceeds the allowed size or dimensions.");

            if (response.StatusCode == HttpStatusCode.UnsupportedMediaType)
                return OcrFailure(StatusCodes.Status415UnsupportedMediaType, "Unsupported image format.");

            if (response.StatusCode == HttpStatusCode.ServiceUnavailable)
                return OcrFailure(StatusCodes.Status503ServiceUnavailable, "OCR service unavailable");

            return OcrFailure(StatusCodes.Status502BadGateway, "OCR processing failed");
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return OcrFailure(StatusCodes.Status503ServiceUnavailable, "OCR service unavailable");
        }
        catch (HttpRequestException)
        {
            return OcrFailure(StatusCodes.Status503ServiceUnavailable, "OCR service unavailable");
        }
        catch (JsonException)
        {
            return OcrFailure(StatusCodes.Status502BadGateway, "OCR processing failed");
        }
    }

    static JsonHttpResult<ApiMessage> OcrFailure(int statusCode, string message) =>
        TypedResults.Json(new ApiMessage(message), statusCode: statusCode);
}

public record CreateInvoiceRequest(
    string? EnterpriseName,
    decimal? TotalAmount,
    string? ImageUrl
);

/// <summary>Fields read from an invoice image. Values are OCR text, including the date and amount.</summary>
public sealed record OcrResponse(
    string RawText,
    string? VendorName,
    string? InvoiceDate,
    string? TotalAmount);

/// <summary>Short error text. Clients read the message field.</summary>
public sealed record ApiMessage(string Message);
