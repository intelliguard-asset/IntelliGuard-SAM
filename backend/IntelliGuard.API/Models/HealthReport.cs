namespace IntelliGuard.API.Models;

public class HealthReport
{
    public int ReportId { get; set; }
    public int AssetId { get; set; }
    public required string CurrentStatus { get; set; }
    public int? BatteryHealth { get; set; }
    public DateTime ReportDate { get; set; } = DateTime.UtcNow;
    
    // Navigation property
    public Asset? Asset { get; set; }
}
