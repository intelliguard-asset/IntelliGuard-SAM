using System;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using IntelliGuard.WindowsAgent.Services;
using IntelliGuard.WindowsAgent.Services.Commands;

namespace IntelliGuard.WindowsAgent
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            await CreateHostBuilder(args)
                .Build()
                .RunAsync();
        }

        public static IHostBuilder CreateHostBuilder(string[] args) =>
            Host.CreateDefaultBuilder(args)
                .UseContentRoot(AppContext.BaseDirectory)
                .UseWindowsService()
                .ConfigureLogging(logging =>
                {
                    // Disable Windows Event Log provider to prevent startup crash
                    logging.ClearProviders();

                    // Enable console and debug logging
                    logging.AddConsole();
                    logging.AddDebug();
                })
                .ConfigureServices((hostContext, services) =>
                {
                    var baseUrl = hostContext.Configuration["Agent:BaseUrl"]
                        ?? throw new InvalidOperationException(
                            "Agent:BaseUrl is not configured."
                        );

                    // Backend API communication
                    services.AddSingleton(provider =>
                        new ApiClient(baseUrl)
                    );

                    // Agent commands
                    services.AddSingleton<LockCommand>();
                    services.AddSingleton<WipeCommand>();
                    services.AddSingleton<CommandHandler>();

                    // Persistent lockdown state
                    services.AddSingleton<LockdownState>();

                    // Background Windows Agent
                    services.AddHostedService<WindowsAgentWorker>();

                    // Persistent lock enforcement
                    services.AddHostedService<LockdownEnforcementService>();
                });
    }
}