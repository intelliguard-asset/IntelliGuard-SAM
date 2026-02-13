namespace IntelliGuard.API.Models;

public class Invoice
{
    public int InvoiceId { get; set; }
    public string? ImageUrl { get; set; }
    public string? EnterpriseName { get; set; }
    public decimal? TotalAmount { get; set; }
    public DateTime ProcessedDate { get; set; } = DateTime.UtcNow;
    public bool IsVerified { get; set; } = false;
    public int? UserId { get; set; }
    
    // Navigation property
    public User? User { get; set; }
}
