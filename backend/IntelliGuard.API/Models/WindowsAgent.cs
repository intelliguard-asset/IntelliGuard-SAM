namespace IntelliGuard.API.Models;

public class WindowsAgent
{
    public int AgentId { get; set; }
    public int AssetId { get; set; }
    public DateTime LastCheckIn { get; set; } = DateTime.UtcNow;
    public string? Task { get; set; }
    public string? Status { get; set; }
    public string? TokenHash { get; set; }
    public bool IsRevoked { get; set; }
    public string? Hostname { get; set; }
    public string? OsVersion { get; set; }
    public string? AgentVersion { get; set; }

    public Asset? Asset { get; set; }
    public ICollection<Command> Commands { get; set; } = new List<Command>();
}
