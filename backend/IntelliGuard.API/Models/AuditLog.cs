namespace IntelliGuard.API.Models;

public class AuditLog
{
    public int LogId { get; set; }
    public int AssetId { get; set; }
    public required string ActionType { get; set; } // StatusChange, Login, LockCommand, etc.
    public string? Details { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    
    // Navigation property
    public Asset? Asset { get; set; }
}
