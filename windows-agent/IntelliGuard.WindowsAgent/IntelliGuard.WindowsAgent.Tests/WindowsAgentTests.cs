using System.Net;
using System.Text;
using System.Text.Json;
using IntelliGuard.WindowsAgent.Services;
using IntelliGuard.WindowsAgent.Services.Commands;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace IntelliGuard.WindowsAgent.Tests;

public class WindowsAgentTests
{
    [Fact]
    public void LockdownState_StolenLocks_ActiveAndMaintenanceUnlock()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"ig-agent-test-{Guid.NewGuid()}");
        try
        {
            var state = new LockdownState(tempDir);
            Assert.False(state.IsLocked);

            state.UpdateStatus("Stolen");
            Assert.True(state.IsLocked);

            // Unknown status preserves lock
            state.UpdateStatus("UnknownStatus");
            Assert.True(state.IsLocked);

            // Maintenance must unlock a recovered laptop
            state.UpdateStatus("Maintenance");
            Assert.False(state.IsLocked);

            state.UpdateStatus("Stolen");
            Assert.True(state.IsLocked);

            state.UpdateStatus("Active");
            Assert.False(state.IsLocked);

            // Reloading from disk preserves unlocked state
            var reloaded = new LockdownState(tempDir);
            Assert.False(reloaded.IsLocked);
        }
        finally
        {
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public async Task ApiClient_TrimsTrailingSlash_AndSendsAgentKeyHeader()
    {
        var handler = new StubHttpMessageHandler((req, _) =>
        {
            Assert.Equal("https://demo.intelli-guard.me/api/agents/1/heartbeat", req.RequestUri!.ToString());
            Assert.True(req.Headers.TryGetValues("X-Agent-Key", out var keys));
            Assert.Equal("ig_agt_test_123", keys.Single());

            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(
                    JsonSerializer.Serialize(new { agentId = 1, assetId = 1002, assetStatus = "Active" }),
                    Encoding.UTF8,
                    "application/json")
            });
        });

        var client = new ApiClient("https://demo.intelli-guard.me/", "ig_agt_test_123", handler);
        var hb = await client.SendHeartbeatAsync(1, "Online", 90);

        Assert.NotNull(hb);
        Assert.Equal("Active", hb!.AssetStatus);
    }

    [Fact]
    public async Task Worker_WipeCommandDoesNotBlockSubsequentLockCommand()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"ig-worker-test-{Guid.NewGuid()}");
        var completedIds = new List<int>();
        var lockExecuted = false;

        try
        {
            var handler = new StubHttpMessageHandler((req, _) =>
            {
                var path = req.RequestUri!.AbsolutePath;
                if (path == "/api/agents/1/heartbeat")
                {
                    return Task.FromResult(JsonOk(new { agentId = 1, assetId = 1002, assetStatus = "Stolen" }));
                }

                if (path == "/api/agents/1/commands")
                {
                    return Task.FromResult(JsonOk(new
                    {
                        commands = new[]
                        {
                            new { commandId = 10, commandList = "Wipe", isExecuted = false },
                            new { commandId = 11, commandList = "Lock", isExecuted = false }
                        }
                    }));
                }

                if (path.EndsWith("/complete"))
                {
                    var idPart = path.Split('/')[^2];
                    completedIds.Add(int.Parse(idPart));
                    return Task.FromResult(JsonOk(new { message = "ok" }));
                }

                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.NotFound));
            });

            var apiClient = new ApiClient("https://demo.intelli-guard.me", "ig_agt_test_123", handler);
            var lockCommand = new FakeLockCommand(() => { lockExecuted = true; return true; });
            var wipeCommand = new WipeCommand(NullLogger<WipeCommand>.Instance);
            var commandHandler = new CommandHandler(lockCommand, wipeCommand, NullLogger<CommandHandler>.Instance);
            var lockdownState = new LockdownState(tempDir);

            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Agent:AgentId"] = "1",
                    ["Agent:AssetId"] = "1002"
                })
                .Build();

            var worker = new WindowsAgentWorker(
                apiClient,
                commandHandler,
                lockdownState,
                NullLogger<WindowsAgentWorker>.Instance,
                config);

            await worker.RunCycleAsync();

            Assert.True(lockExecuted);
            Assert.True(lockdownState.IsLocked);
            Assert.Equal([10, 11], completedIds);
        }
        finally
        {
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public async Task Worker_UsesCommandsFromHeartbeat_WithoutCallingGetCommands()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"ig-hb-cmd-{Guid.NewGuid()}");
        var getCommandsCalled = false;
        var completedIds = new List<int>();

        try
        {
            var handler = new StubHttpMessageHandler((req, _) =>
            {
                var path = req.RequestUri!.AbsolutePath;
                if (path == "/api/agents/1/heartbeat")
                {
                    return Task.FromResult(JsonOk(new
                    {
                        agentId = 1,
                        assetId = 1002,
                        assetStatus = "Stolen",
                        commands = new[]
                        {
                            new { commandId = 99, commandList = "Lock", isExecuted = false }
                        }
                    }));
                }

                if (path == "/api/agents/1/commands")
                {
                    getCommandsCalled = true;
                    return Task.FromResult(JsonOk(new { commands = Array.Empty<object>() }));
                }

                if (path.EndsWith("/complete"))
                {
                    completedIds.Add(int.Parse(path.Split('/')[^2]));
                    return Task.FromResult(JsonOk(new { message = "ok" }));
                }

                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.NotFound));
            });

            var apiClient = new ApiClient("https://demo.intelli-guard.me", "ig_agt_test_123", handler);
            var lockCommand = new FakeLockCommand(() => true);
            var commandHandler = new CommandHandler(lockCommand, new WipeCommand(NullLogger<WipeCommand>.Instance), NullLogger<CommandHandler>.Instance);
            var lockdownState = new LockdownState(tempDir);
            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Agent:AgentId"] = "1",
                    ["Agent:AssetId"] = "1002"
                })
                .Build();

            var worker = new WindowsAgentWorker(apiClient, commandHandler, lockdownState, NullLogger<WindowsAgentWorker>.Instance, config);
            await worker.RunCycleAsync();

            Assert.False(getCommandsCalled);
            Assert.Equal([99], completedIds);
        }
        finally
        {
            if (Directory.Exists(tempDir))
                Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public void FileLoggerProvider_WritesRollingDailyLogFile()
    {
        var logDir = Path.Combine(Path.GetTempPath(), $"ig-log-test-{Guid.NewGuid()}");
        try
        {
            using var provider = new FileLoggerProvider(logDir);
            var logger = provider.CreateLogger("TestCategory");
            logger.LogInformation("Agent started cleanly");

            var files = Directory.GetFiles(logDir, "agent-*.log");
            Assert.Single(files);
            var content = File.ReadAllText(files[0]);
            Assert.Contains("Agent started cleanly", content);
        }
        finally
        {
            if (Directory.Exists(logDir))
                Directory.Delete(logDir, recursive: true);
        }
    }

    [Fact]
    public void IsUsableSerial_RejectsOemPlaceholders_AndAcceptsRealSerials()
    {
        Assert.False(Program.IsUsableSerial(null));
        Assert.False(Program.IsUsableSerial("   "));
        Assert.False(Program.IsUsableSerial("To Be Filled By O.E.M."));
        Assert.False(Program.IsUsableSerial("Default string"));
        Assert.False(Program.IsUsableSerial("00000000"));
        Assert.True(Program.IsUsableSerial("5CD2140ABC"));
    }

    private static HttpResponseMessage JsonOk(object payload) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
    };

    private sealed class FakeLockCommand(Func<bool> onExecute)
        : LockCommand(NullLogger<LockCommand>.Instance)
    {
        public override bool Execute() => onExecute();
    }

    private sealed class StubHttpMessageHandler(
        Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> handler)
        : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken) => handler(request, cancellationToken);
    }
}
