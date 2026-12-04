using System;
using System.IO;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Win32;
using IntelliGuard.WindowsAgent.Services;
using IntelliGuard.WindowsAgent.Services.Commands;

namespace IntelliGuard.WindowsAgent
{
    public class Program
    {
        public static async Task<int> Main(string[] args)
        {
            if (args.Length > 0 && string.Equals(args[0], "--enroll", StringComparison.OrdinalIgnoreCase))
                return await RunEnrollAsync(args);

            await CreateHostBuilder(args)
                .Build()
                .RunAsync();
            return 0;
        }

        public static IHostBuilder CreateHostBuilder(string[] args)
        {
            var lockdownState = new LockdownState();
            var agentConfigFile = Path.Combine(lockdownState.DirectoryPath, "agent.json");

            return Host.CreateDefaultBuilder(args)
                .UseContentRoot(AppContext.BaseDirectory)
                .UseWindowsService()
                .ConfigureAppConfiguration((_, config) =>
                {
                    config.AddJsonFile(agentConfigFile, optional: true, reloadOnChange: false);
                })
                .ConfigureLogging(logging =>
                {
                    logging.ClearProviders();
                    logging.AddConsole();
                    logging.AddDebug();
                    logging.AddProvider(new FileLoggerProvider(Path.Combine(lockdownState.DirectoryPath, "logs")));
                })
                .ConfigureServices((hostContext, services) =>
                {
                    var baseUrl = hostContext.Configuration["Agent:BaseUrl"]
                        ?? throw new InvalidOperationException(
                            "Agent:BaseUrl is not configured."
                        );

                    services.AddSingleton(lockdownState);

                    var keyFile = Path.Combine(lockdownState.DirectoryPath, "agent.key");
                    var apiKey = hostContext.Configuration["Agent:ApiKey"];
                    if (string.IsNullOrWhiteSpace(apiKey) && File.Exists(keyFile))
                        apiKey = File.ReadAllText(keyFile).Trim();

                    if (string.IsNullOrWhiteSpace(apiKey))
                        throw new InvalidOperationException(
                            $"Agent API key not configured. Run --enroll or write key to {keyFile}."
                        );

                    services.AddSingleton(new ApiClient(baseUrl, apiKey));
                    services.AddSingleton<LockCommand>();
                    services.AddSingleton<WipeCommand>();
                    services.AddSingleton<CommandHandler>();
                    services.AddHostedService<WindowsAgentWorker>();
                    services.AddHostedService<LockdownEnforcementService>();
                });
        }

        private static async Task<int> RunEnrollAsync(string[] args)
        {
            string? server = null, token = null, serial = null, model = null;
            for (var i = 1; i < args.Length - 1; i++)
            {
                if (args[i] == "--server") server = args[++i];
                else if (args[i] == "--token") token = args[++i];
                else if (args[i] == "--serial") serial = args[++i];
                else if (args[i] == "--model") model = args[++i];
            }

            if (string.IsNullOrWhiteSpace(server) || string.IsNullOrWhiteSpace(token))
            {
                Console.Error.WriteLine("Usage: IntelliGuard.WindowsAgent --enroll --server <url> --token <token> [--serial <serial>] [--model <model>]");
                return 1;
            }

            var lockdownState = new LockdownState();
            serial ??= ResolveDeviceSerial(lockdownState.DirectoryPath);

            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
            var payload = JsonSerializer.Serialize(new
            {
                enrollmentToken = token.Trim(),
                serialNumber = serial,
                modelName = model,
                hostname = Environment.MachineName,
                osVersion = Environment.OSVersion.VersionString,
                agentVersion = typeof(Program).Assembly.GetName().Version?.ToString() ?? "1.0.0"
            });

            var response = await http.PostAsync(
                $"{server.TrimEnd('/')}/api/agents/enroll",
                new StringContent(payload, Encoding.UTF8, "application/json"));

            var body = await response.Content.ReadAsStringAsync();
            if (!response.IsSuccessStatusCode)
            {
                Console.Error.WriteLine($"Enrollment failed ({(int)response.StatusCode}): {body}");
                return 1;
            }

            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            var agentId = root.GetProperty("agentId").GetInt32();
            var assetId = root.GetProperty("assetId").GetInt32();
            var apiKey = root.GetProperty("apiKey").GetString()!;

            File.WriteAllText(Path.Combine(lockdownState.DirectoryPath, "agent.key"), apiKey);
            File.WriteAllText(
                Path.Combine(lockdownState.DirectoryPath, "agent.json"),
                JsonSerializer.Serialize(new
                {
                    Agent = new
                    {
                        BaseUrl = server.TrimEnd('/'),
                        AgentId = agentId,
                        AssetId = assetId
                    }
                }, new JsonSerializerOptions { WriteIndented = true }));

            Console.WriteLine($"Enrolled AgentId={agentId}, AssetId={assetId}, Serial={serial}");
            return 0;
        }

        internal static string ResolveDeviceSerial(string stateDir)
        {
            if (OperatingSystem.IsWindows())
            {
                var biosSerial = Registry.GetValue(
                    @"HKEY_LOCAL_MACHINE\HARDWARE\DESCRIPTION\System\BIOS",
                    "SystemSerialNumber",
                    null) as string;

                if (IsUsableSerial(biosSerial))
                    return biosSerial!.Trim();
            }

            var fallbackFile = Path.Combine(stateDir, "device.serial");
            if (File.Exists(fallbackFile))
            {
                var saved = File.ReadAllText(fallbackFile).Trim();
                if (!string.IsNullOrEmpty(saved))
                    return saved;
            }

            var generated = $"IG-{Guid.NewGuid():N}"[..20];
            File.WriteAllText(fallbackFile, generated);
            return generated;
        }

        internal static bool IsUsableSerial(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return false;

            var trimmed = value.Trim();
            if (trimmed.Length < 4)
                return false;

            var lower = trimmed.ToLowerInvariant();
            string[] placeholders =
            [
                "to be filled", "default string", "not specified",
                "unavailable", "none", "o.e.m", "system serial"
            ];
            foreach (var p in placeholders)
            {
                if (lower.Contains(p))
                    return false;
            }

            return trimmed.Replace("0", "").Replace("F", "").Replace("f", "").Length > 0;
        }
    }
}
