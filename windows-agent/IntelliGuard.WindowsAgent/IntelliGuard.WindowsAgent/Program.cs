using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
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
                .UseWindowsService()
                .ConfigureServices((hostContext, services) =>
                {
                    // Backend API communication
                    services.AddSingleton(provider =>
                        new ApiClient(
                            "http://192.168.0.10:5236"
                        )
                    );

                    // Agent commands
                    services.AddSingleton<LockCommand>();
                    services.AddSingleton<WipeCommand>();
                    services.AddSingleton<CommandHandler>();

                    // Background Windows Agent
                    services.AddHostedService<WindowsAgentWorker>();
                });
    }
}