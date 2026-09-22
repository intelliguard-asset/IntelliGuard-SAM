using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using IntelliGuard.API.Data;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IntelliGuard.API.Tests;

public class ApiStabilityTests : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client;
    private readonly ApiFactory _factory;
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public ApiStabilityTests(ApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Health_ReturnsOk()
    {
        var response = await _client.GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Login_WithValidAdmin_ReturnsToken()
    {
        var login = await LoginAsync("admin_01", "Admin123!");

        Assert.False(string.IsNullOrWhiteSpace(login.Token));
        Assert.Equal("Administrator", login.User?.Role);
    }

    [Fact]
    public async Task GetAssets_WithoutToken_ReturnsUnauthorized()
    {
        var response = await _client.GetAsync("/api/assets");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateAsset_WithoutToken_ReturnsUnauthorized()
    {
        var response = await _client.PostAsJsonAsync("/api/assets", new
        {
            serialNumber = "SN-NO-AUTH",
            modelName = "Test Laptop"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateAsset_EmptySerial_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "  ",
            modelName = "Test Laptop"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateAsset_DuplicateSerial_ReturnsConflict()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-2024-001",
            modelName = "Duplicate"
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task CreateAsset_InvalidStatus_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-STATUS-BAD",
            modelName = "Test Laptop",
            currentStatus = "Lost"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task MarkStolen_AsStaff_ReturnsForbidden()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Put, "/api/assets/1001/mark-stolen", token);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task MarkStolen_AsAdmin_QueuesLockCommand()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var response = await SendAsync(HttpMethod.Put, "/api/assets/1002/mark-stolen", token);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Stolen", body.GetProperty("currentStatus").GetString());
        Assert.True(body.GetProperty("hasAgent").GetBoolean());

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var lockQueued = db.Commands.Any(c => c.AgentId == 1 && c.CommandList == "Lock" && !c.IsExecuted);
        Assert.True(lockQueued);
    }

    [Fact]
    public async Task CreateInvoice_SetsUserIdFromToken()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var create = await SendJsonAsync(HttpMethod.Post, "/api/invoices", token, new
        {
            enterpriseName = "TechSupply Co.",
            totalAmount = 1499.99,
            imageUrl = "https://example.com/invoice.jpg"
        });

        Assert.Equal(HttpStatusCode.Created, create.StatusCode);

        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        Assert.Equal(1, created.GetProperty("userId").GetInt32());
    }

    [Fact]
    public async Task VerifyInvoice_AsStaff_ReturnsForbidden()
    {
        var adminToken = await LoginTokenAsync("admin_01", "Admin123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/invoices", adminToken, new
        {
            enterpriseName = "Staff Verify Block",
            totalAmount = 10
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var invoiceId = created.GetProperty("invoiceId").GetInt32();

        var staffToken = await LoginTokenAsync("staff_johnd", "Staff123!");
        var response = await SendAsync(HttpMethod.Put, $"/api/invoices/{invoiceId}/verify", staffToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private async Task<string> LoginTokenAsync(string username, string password)
    {
        var login = await LoginAsync(username, password);
        Assert.False(string.IsNullOrWhiteSpace(login.Token));
        return login.Token!;
    }

    private async Task<LoginResult> LoginAsync(string username, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login", new { username, password });
        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<LoginResult>(JsonOptions);
        Assert.NotNull(result);
        return result!;
    }

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, string token)
    {
        var request = new HttpRequestMessage(method, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await _client.SendAsync(request);
    }

    private async Task<HttpResponseMessage> SendJsonAsync<T>(HttpMethod method, string url, string token, T body)
    {
        var request = new HttpRequestMessage(method, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = JsonContent.Create(body);
        return await _client.SendAsync(request);
    }

    private sealed class LoginResult
    {
        public string? Token { get; set; }
        public LoginUser? User { get; set; }
    }

    private sealed class LoginUser
    {
        public string? Role { get; set; }
    }
}
