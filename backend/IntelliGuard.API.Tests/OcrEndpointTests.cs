using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IntelliGuard.API.Tests;

public class OcrEndpointTests
{
    [Fact]
    public async Task ScanInvoice_WithoutToken_ReturnsUnauthorized()
    {
        await using var factory = new OcrApiFactory(new StatusHandler(HttpStatusCode.OK));
        var client = factory.CreateClient();

        var response = await client.PostAsync("/api/invoices/ocr", ImageContent());

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ScanInvoice_WithoutFile_ReturnsBadRequest()
    {
        await using var factory = new OcrApiFactory(new StatusHandler(HttpStatusCode.OK));
        var client = factory.CreateClient();
        var token = await LoginAsync(client);
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/invoices/ocr");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = ImageContent(bytes: []);

        var response = await client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Invoice image is required", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task ScanInvoice_ForwardsImageAndReturnsOcrJson()
    {
        var handler = new StatusHandler(HttpStatusCode.OK, """
            {"rawText":"INVOICE","vendorName":"Acme","invoiceDate":"January 2, 2024","totalAmount":"10.00"}
            """);
        await using var factory = new OcrApiFactory(handler);
        var client = factory.CreateClient();
        var token = await LoginAsync(client);
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/invoices/ocr");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = ImageContent();

        var response = await client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("/ocr", handler.Path);
        Assert.Matches("""name="?image"?""", handler.Body);
        Assert.Equal("Acme", body.GetProperty("vendorName").GetString());
        Assert.Equal("January 2, 2024", body.GetProperty("invoiceDate").GetString());
        Assert.Equal("10.00", body.GetProperty("totalAmount").GetString());
        Assert.Equal("INVOICE", body.GetProperty("rawText").GetString());
    }

    [Fact]
    public async Task ScanInvoice_WhenOcrServiceDown_ReturnsServiceUnavailable()
    {
        await using var factory = new OcrApiFactory(new DownHandler());
        var client = factory.CreateClient();
        var token = await LoginAsync(client);
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/invoices/ocr");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = ImageContent();

        var response = await client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("OCR service unavailable", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task ScanInvoice_WhenOcrServiceFails_ReturnsBadGateway()
    {
        await using var factory = new OcrApiFactory(new StatusHandler(HttpStatusCode.InternalServerError));
        var client = factory.CreateClient();
        var token = await LoginAsync(client);
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/invoices/ocr");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = ImageContent();

        var response = await client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
        Assert.Equal("OCR processing failed", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task ScanInvoice_WhenOcrReturns413_ReturnsPayloadTooLarge()
    {
        await using var factory = new OcrApiFactory(new StatusHandler(HttpStatusCode.RequestEntityTooLarge));
        var client = factory.CreateClient();
        var token = await LoginAsync(client);
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/invoices/ocr");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = ImageContent();

        var response = await client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Equal("Invoice image exceeds the allowed size or dimensions.", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task ScanInvoice_WhenOcrReturns415_ReturnsUnsupportedMediaType()
    {
        await using var factory = new OcrApiFactory(new StatusHandler(HttpStatusCode.UnsupportedMediaType));
        var client = factory.CreateClient();
        var token = await LoginAsync(client);
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/invoices/ocr");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = ImageContent();

        var response = await client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, response.StatusCode);
        Assert.Equal("Unsupported image format.", body.GetProperty("message").GetString());
    }

    private static async Task<string> LoginAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login", new
        {
            username = "staff_johnd",
            password = "Staff123!"
        });
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        return body.GetProperty("token").GetString()!;
    }

    private static MultipartFormDataContent ImageContent(byte[]? bytes = null)
    {
        var content = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes ?? [0xFF, 0xD8, 0xFF]);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        content.Add(file, "image", "invoice.jpg");
        return content;
    }

    private sealed class OcrApiFactory(HttpMessageHandler handler) : ApiFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureTestServices(services =>
            {
                services.AddHttpClient("OcrService")
                    .ConfigurePrimaryHttpMessageHandler(() => handler);
            });
        }
    }

    private sealed class StatusHandler(HttpStatusCode status, string? json = null) : HttpMessageHandler
    {
        public string? Path { get; private set; }
        public string? Body { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            Path = request.RequestUri?.AbsolutePath;
            Body = request.Content is null
                ? null
                : await request.Content.ReadAsStringAsync(cancellationToken);

            var response = new HttpResponseMessage(status);
            if (json is not null)
                response.Content = new StringContent(json, Encoding.UTF8, "application/json");
            return response;
        }
    }

    private sealed class DownHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken) =>
            throw new HttpRequestException("down");
    }
}
