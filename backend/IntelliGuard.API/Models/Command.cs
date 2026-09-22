namespace IntelliGuard.API.Models;

public class Command
{
    public int CommandId { get; set; }
    public required string CommandList { get; set; }
    public int AgentId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsExecuted { get; set; }

    public WindowsAgent? Agent { get; set; }
}
