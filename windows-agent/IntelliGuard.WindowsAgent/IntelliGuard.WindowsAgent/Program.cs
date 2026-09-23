using IntelliGuard.WindowsAgent.Services;

var baseUrl = "http://192.168.56.101:5236"; //server VM IP
var agentId = 1;

var apiClient = new ApiClient(baseUrl);

Console.WriteLine("Windows Agent started...\n");

while (true)
{
    try
    {
        Console.WriteLine("---- New Cycle ----");

        var loggedIn = await apiClient.LoginAsync("admin_01", "Admin123!");
        if (!loggedIn)
        {
            Console.WriteLine("Login failed.");
            await Task.Delay(5000);
            continue;
        }

        Console.WriteLine("Login success.");

        var heartbeatSent = await apiClient.SendHeartbeatAsync(agentId, "Online", 85);
        Console.WriteLine(heartbeatSent ? "Heartbeat sent." : "Heartbeat failed.");

        var commands = await apiClient.GetCommandsAsync(agentId);

        if (commands.Count > 0)
        {
            var command = commands[0];

            Console.WriteLine($"Command received: {command.CommandList}");

            // Simulate command execution
            if (command.CommandList.Equals("Lock", StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine("Simulating system lock...");
            }
            else if (command.CommandList.Equals("Wipe", StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine("Simulating system wipe...");
            }
            else
            {
                Console.WriteLine("Unknown command. Simulating generic execution...");
            }

            var completed = await apiClient.CompleteCommandAsync(
                agentId,
                command.CommandId,
                "Command executed successfully"
            );

            Console.WriteLine(completed
                ? "Command marked as completed."
                : "Failed to complete command.");
        }
        else
        {
            Console.WriteLine("No commands.");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error: {ex.Message}");
    }

    Console.WriteLine("Waiting 5 seconds...\n");
    await Task.Delay(5000);
}