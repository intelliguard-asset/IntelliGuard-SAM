namespace IntelliGuard.API.Models;

public class Asset
{
    public int AssetId { get; set; }
    public required string SerialNumber { get; set; }
    public required string ModelName { get; set; }
    public required string CurrentStatus { get; set; } // Active, Stolen, Maintenance
    public int? AssignedUserId { get; set; }
    public DateTime PurchaseDate { get; set; }
    
    // Navigation properties
    public User? AssignedUser { get; set; }
    public ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();
    public WindowsAgent? WindowsAgent { get; set; }
    public ICollection<HealthReport> HealthReports { get; set; } = new List<HealthReport>();
}
