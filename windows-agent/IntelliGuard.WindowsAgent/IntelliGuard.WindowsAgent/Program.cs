using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using IntelliGuard.WindowsAgent.Services;

namespace IntelliGuard.WindowsAgent
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            await CreateHostBuilder(args).Build().RunAsync();
        }

        public static IHostBuilder CreateHostBuilder(string[] args) =>
            Host.CreateDefaultBuilder(args)
                .UseWindowsService()
                .ConfigureServices((hostContext, services) =>
                {
                    services.AddSingleton(provider => new ApiClient("http://192.168.56.101:5236"));
                    services.AddHostedService<WindowsAgentWorker>();
                });
    }
}