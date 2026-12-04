using System.Text;
using System.Text.Json;
using IntelliGuard.API.Data;
using IntelliGuard.API.Endpoints;
using IntelliGuard.API.Extensions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

var jwtSecretKey = builder.Configuration["Jwt:SecretKey"]
    ?? throw new InvalidOperationException("JWT SecretKey is not configured. Set Jwt:SecretKey in appsettings.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "IntelliGuard.API";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "IntelliGuard.Clients";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecretKey)),
            RoleClaimType = System.Security.Claims.ClaimTypes.Role
        };
    })
    .AddScheme<AuthenticationSchemeOptions, AgentKeyAuthenticationHandler>(
        AgentKeyAuthenticationHandler.SchemeName,
        null);

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Admin", policy => policy.RequireRole("Administrator"));
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("DevPolicy", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new BlankNullableDateTimeConverter());
});

builder.Services.AddHttpClient("OcrService", client =>
{
    client.BaseAddress = new Uri(builder.Configuration["OcrService:BaseUrl"] ?? "http://127.0.0.1:5001");
    client.Timeout = TimeSpan.FromSeconds(60); // tesseract runs 3 passes
});

builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var error = context.Features.Get<IExceptionHandlerFeature>()?.Error;
        var statusCode = error is BadHttpRequestException badRequest
            ? badRequest.StatusCode
            : error is JsonException
                ? StatusCodes.Status400BadRequest
                : StatusCodes.Status500InternalServerError;

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new
        {
            message = error is BadHttpRequestException or JsonException
                ? "Invalid request body"
                : "An unexpected error occurred."
        });
    });
});

app.UseStatusCodePages(async statusContext =>
{
    var response = statusContext.HttpContext.Response;
    if (response.StatusCode != StatusCodes.Status400BadRequest)
        return;

    response.ContentType = "application/json";
    await response.WriteAsJsonAsync(new { message = "Invalid request body" });
});

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    if (context.Database.IsRelational())
        await context.Database.MigrateAsync();
    var seedDemoData = app.Environment.IsDevelopment() || app.Environment.IsEnvironment("Testing");
    var initialAdminPassword = builder.Configuration["Admin:InitialPassword"]
        ?? Environment.GetEnvironmentVariable("ADMIN_INITIAL_PASSWORD");
    await DbSeeder.SeedAsync(context, seedDemoData, initialAdminPassword);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseCors("DevPolicy");
}

if (!app.Environment.IsEnvironment("Testing")
    && builder.Configuration.GetValue<bool>("HTTPS_REDIRECTION_ENABLED"))
{
    app.UseHttpsRedirection();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", async (ApplicationDbContext db, IHttpClientFactory httpClientFactory, CancellationToken cancellationToken) =>
{
    var ocrHealthy = false;
    try
    {
        using var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        cts.CancelAfter(TimeSpan.FromSeconds(2));
        var ocrResp = await httpClientFactory.CreateClient("OcrService").GetAsync("/health", cts.Token);
        ocrHealthy = ocrResp.IsSuccessStatusCode;
    }
    catch
    {
        ocrHealthy = false;
    }

    try
    {
        var canConnect = await db.Database.CanConnectAsync(cancellationToken);
        return Results.Ok(new
        {
            status = canConnect && ocrHealthy ? "healthy" : "degraded",
            message = "IntelliGuard API is running",
            database = canConnect ? "connected" : "disconnected",
            ocr = ocrHealthy ? "connected" : "disconnected",
            timestamp = DateTime.UtcNow
        });
    }
    catch
    {
        return Results.Ok(new
        {
            status = "degraded",
            message = "API is running but database connection failed",
            database = "disconnected",
            ocr = ocrHealthy ? "connected" : "disconnected",
            timestamp = DateTime.UtcNow
        });
    }
})
.WithName("HealthCheck");

app.MapAuthEndpoints();
app.MapUserEndpoints();
app.MapAssetEndpoints();
app.MapAgentEndpoints();
app.MapInvoiceEndpoints();
app.MapFallbackToFile("index.html");

app.Run();

public partial class Program { }
