using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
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
    public async Task Login_WithEmail_ReturnsToken()
    {
        var login = await LoginAsync("admin@intelliguard.com", "Admin123!");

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
    public async Task CreateAsset_StolenStatus_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-STOLEN-CREATE",
            modelName = "Test Laptop",
            currentStatus = "Stolen"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateAsset_UnknownAssignedUser_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-BAD-USER",
            modelName = "Test Laptop",
            assignedUserId = 99999
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateAsset_DateOnlyPurchaseDate_ReturnsUtc()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-DATE-UTC",
            modelName = "Test Laptop",
            purchaseDate = "2024-01-31"
        });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.EndsWith("Z", body.GetProperty("purchaseDate").GetString());
        Assert.StartsWith("2024-01-31", body.GetProperty("purchaseDate").GetString());
    }

    [Fact]
    public async Task UpdateAsset_StolenStatus_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Put, "/api/assets/1001", token, new
        {
            currentStatus = "Stolen"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateAsset_UnknownAssignedUser_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Put, "/api/assets/1001", token, new
        {
            assignedUserId = 99999
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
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
    public async Task CreateAsset_BlankDates_ReturnsCreated()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-BLANK-DATES",
            modelName = "Test Laptop",
            purchaseDate = "",
            warrantyExpiry = "yyyy-mm-dd"
        });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(JsonValueKind.Null, body.GetProperty("warrantyExpiry").ValueKind);
        Assert.False(string.IsNullOrWhiteSpace(body.GetProperty("purchaseDate").GetString()));
    }

    [Fact]
    public async Task CreateAsset_MalformedJson_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/assets");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = new StringContent("{", Encoding.UTF8, "application/json");

        var response = await _client.SendAsync(request);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Invalid request body", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task MarkStolen_AsStaff_ReturnsOk()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Put, "/api/assets/1001/mark-stolen", token);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Stolen", body.GetProperty("currentStatus").GetString());

        var detail = await SendAsync(HttpMethod.Get, "/api/assets/1001", token);
        var asset = await detail.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        Assert.Contains(asset.GetProperty("auditLogs").EnumerateArray(), log =>
            log.GetProperty("details").GetString() == "Marked as Stolen by John Doe");
    }

    [Fact]
    public async Task MarkStolen_AsAdmin_QueuesLockCommand()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var recover = await SendJsonAsync(HttpMethod.Put, "/api/assets/1002", token, new
        {
            currentStatus = "Active"
        });
        Assert.Equal(HttpStatusCode.OK, recover.StatusCode);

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
    public async Task GetUsers_ReturnsAssignPickerFields()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Get, "/api/users", token);
        var users = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(users.EnumerateArray(), user =>
            user.GetProperty("fullName").GetString() == "John Doe"
            && user.GetProperty("department").GetString() == "Operations"
            && user.GetProperty("email").GetString() == "john.doe@company.com"
            && user.GetProperty("role").GetString() == "Staff"
            && user.TryGetProperty("location", out _)
            && user.GetProperty("userId").GetInt32() == 2);
    }

    [Fact]
    public async Task GetUserById_Existing_ReturnsUser()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Get, "/api/users/2", token);
        var user = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, user.GetProperty("userId").GetInt32());
        Assert.Equal("John Doe", user.GetProperty("fullName").GetString());
        Assert.Equal("john.doe@company.com", user.GetProperty("email").GetString());
        Assert.Equal("Staff", user.GetProperty("role").GetString());
        Assert.Equal("Operations", user.GetProperty("department").GetString());
    }

    [Fact]
    public async Task GetUserById_Missing_ReturnsNotFound()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Get, "/api/users/99999", token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateUser_ValidPayload_ReturnsCreated()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "Jordan Taylor",
            email = "jordan.taylor@company.com",
            role = "Systems Analyst",
            department = "IT Operations",
            location = "Building A - Floor 2"
        });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var userId = body.GetProperty("userId").GetInt32();
        Assert.True(userId > 0);
        Assert.Equal("Jordan Taylor", body.GetProperty("fullName").GetString());
        Assert.Equal("jordan.taylor@company.com", body.GetProperty("email").GetString());
        Assert.Equal("Systems Analyst", body.GetProperty("role").GetString());
        Assert.Equal("IT Operations", body.GetProperty("department").GetString());
        Assert.Equal("Building A - Floor 2", body.GetProperty("location").GetString());

        var fetched = await SendAsync(HttpMethod.Get, $"/api/users/{userId}", token);
        Assert.Equal(HttpStatusCode.OK, fetched.StatusCode);
    }

    [Fact]
    public async Task CreateUser_BlankEmail_AllowsMultipleUsers()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var first = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "No Email One",
            department = "Ops"
        });
        var second = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "No Email Two",
            department = "Ops"
        });

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
    }

    [Fact]
    public async Task CreateUser_MissingFullName_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "   ",
            department = "IT"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateUser_DuplicateEmail_ReturnsConflict()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "Duplicate Email",
            email = "john.doe@company.com"
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task UpdateUser_ValidPayload_UpdatesFields()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "Before Name",
            email = "before.user@company.com",
            role = "Staff",
            department = "IT",
            location = "Room 1"
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var userId = created.GetProperty("userId").GetInt32();

        var update = await SendJsonAsync(HttpMethod.Put, $"/api/users/{userId}", token, new
        {
            fullName = "After Name",
            email = "after.user@company.com",
            role = "Lead",
            department = "Security",
            location = "Room 2"
        });
        var updated = await update.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, update.StatusCode);
        Assert.Equal("After Name", updated.GetProperty("fullName").GetString());
        Assert.Equal("after.user@company.com", updated.GetProperty("email").GetString());
        Assert.Equal("Lead", updated.GetProperty("role").GetString());
        Assert.Equal("Security", updated.GetProperty("department").GetString());
        Assert.Equal("Room 2", updated.GetProperty("location").GetString());
    }

    [Fact]
    public async Task CreateUser_AsStaff_ReturnsForbidden()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "Escalated User",
            role = "Administrator"
        });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task UpdateUser_AsStaff_ReturnsForbidden()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Put, "/api/users/2", token, new
        {
            role = "Administrator"
        });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DeleteUser_AsStaff_ReturnsForbidden()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Delete, "/api/users/3", token);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DeleteUser_AsAdmin_ReturnsNoContent()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/users", token, new
        {
            fullName = "Temp Employee",
            email = "temp.employee@company.com"
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var userId = created.GetProperty("userId").GetInt32();

        var response = await SendAsync(HttpMethod.Delete, $"/api/users/{userId}", token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var gone = await SendAsync(HttpMethod.Get, $"/api/users/{userId}", token);
        Assert.Equal(HttpStatusCode.NotFound, gone.StatusCode);
    }

    [Fact]
    public async Task GetAssetBySerial_ReturnsDepartment()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Get, "/api/assets/by-serial/SN-2024-001", token);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(1001, body.GetProperty("assetId").GetInt32());
        Assert.Equal("Operations", body.GetProperty("assignedUser").GetProperty("department").GetString());
    }

    [Fact]
    public async Task DeleteAsset_AsStaff_ReturnsForbidden()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendAsync(HttpMethod.Delete, "/api/assets/1001", token);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DeleteAsset_AsAdmin_ReturnsNoContent()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-DELETE-ME",
            modelName = "Temp Laptop",
            manufacturer = "HP",
            location = "Lab",
            warrantyExpiry = "2027-01-31"
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var id = created.GetProperty("assetId").GetInt32();

        var response = await SendAsync(HttpMethod.Delete, $"/api/assets/{id}", token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var gone = await SendAsync(HttpMethod.Get, $"/api/assets/by-serial/SN-DELETE-ME", token);
        Assert.Equal(HttpStatusCode.NotFound, gone.StatusCode);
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
    public async Task UpdateAsset_StolenToActive_ClearsPendingLock()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var stolen = await SendAsync(HttpMethod.Put, "/api/assets/1002/mark-stolen", token);
        Assert.Equal(HttpStatusCode.OK, stolen.StatusCode);

        var response = await SendJsonAsync(HttpMethod.Put, "/api/assets/1002", token, new
        {
            currentStatus = "Active"
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var pending = db.Commands.Any(c => c.AgentId == 1 && c.CommandList == "Lock" && !c.IsExecuted);
        Assert.False(pending);
    }

    [Fact]
    public async Task UpdateAsset_AssignedUserZero_Unassigns()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-UNASSIGN",
            modelName = "Test Laptop",
            assignedUserId = 2
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var id = created.GetProperty("assetId").GetInt32();

        var response = await SendJsonAsync(HttpMethod.Put, $"/api/assets/{id}", token, new
        {
            assignedUserId = 0
        });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(JsonValueKind.Null, body.GetProperty("assignedUserId").ValueKind);
    }

    [Fact]
    public async Task UpdateAsset_ExplicitNullWarrantyExpiry_ClearsWarrantyExpiry()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-CLEAR-WARRANTY",
            modelName = "Test Laptop",
            warrantyExpiry = "2027-06-01"
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var id = created.GetProperty("assetId").GetInt32();

        var update = await SendJsonAsync(HttpMethod.Put, $"/api/assets/{id}", token, new
        {
            warrantyExpiry = (string?)null
        });
        var updated = await update.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, update.StatusCode);
        Assert.Equal(JsonValueKind.Null, updated.GetProperty("warrantyExpiry").ValueKind);
    }

    [Fact]
    public async Task UpdateAsset_OmittedWarrantyExpiry_PreservesWarrantyExpiry()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");
        var create = await SendJsonAsync(HttpMethod.Post, "/api/assets", token, new
        {
            serialNumber = "SN-KEEP-WARRANTY",
            modelName = "Test Laptop",
            warrantyExpiry = "2027-06-01"
        });
        var created = await create.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var id = created.GetProperty("assetId").GetInt32();

        var update = await SendJsonAsync(HttpMethod.Put, $"/api/assets/{id}", token, new
        {
            location = "Room 101"
        });
        var updated = await update.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, update.StatusCode);
        Assert.StartsWith("2027-06-01", updated.GetProperty("warrantyExpiry").GetString());
    }

    [Fact]
    public async Task Login_BadPassword_ReturnsMessage()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login", new
        {
            username = "admin_01",
            password = "wrong"
        });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Invalid username or password", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task UpdateAsset_BlankModelName_ReturnsBadRequest()
    {
        var token = await LoginTokenAsync("staff_johnd", "Staff123!");

        var response = await SendJsonAsync(HttpMethod.Put, "/api/assets/1001", token, new
        {
            modelName = "   "
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AgentHeartbeat_UpsertsSingleHealthReport_AndCommandsCycle()
    {
        var token = await LoginTokenAsync("admin_01", "Admin123!");

        var stolen = await SendAsync(HttpMethod.Put, "/api/assets/1002/mark-stolen", token);
        Assert.Equal(HttpStatusCode.OK, stolen.StatusCode);

        var hb1 = await SendJsonAsync(HttpMethod.Post, "/api/agents/1/heartbeat", token, new { status = "Online", batteryHealth = 85 });
        var hb2 = await SendJsonAsync(HttpMethod.Post, "/api/agents/1/heartbeat", token, new { status = "Online", batteryHealth = 80 });
        Assert.Equal(HttpStatusCode.OK, hb1.StatusCode);
        Assert.Equal(HttpStatusCode.OK, hb2.StatusCode);

        var cmdsResponse = await SendAsync(HttpMethod.Get, "/api/agents/1/commands", token);
        Assert.Equal(HttpStatusCode.OK, cmdsResponse.StatusCode);
        var cmdsBody = await cmdsResponse.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var commands = cmdsBody.GetProperty("commands").EnumerateArray().ToList();
        Assert.Single(commands);
        var cmdId = commands[0].GetProperty("commandId").GetInt32();

        var complete = await SendJsonAsync(HttpMethod.Post, $"/api/agents/1/commands/{cmdId}/complete", token, new { result = "Locked" });
        Assert.Equal(HttpStatusCode.OK, complete.StatusCode);

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(1, db.HealthReports.Count(r => r.AssetId == 1002));
        Assert.Empty(db.Commands.Where(c => c.AgentId == 1 && !c.IsExecuted));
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
