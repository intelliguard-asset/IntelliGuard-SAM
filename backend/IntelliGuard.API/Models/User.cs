namespace IntelliGuard.API.Models;

public class User
{
    public int UserId { get; set; }
    public required string FullName { get; set; }
    public required string Username { get; set; }
    public required string PasswordHash { get; set; }
    public required string Role { get; set; } // Admin or Staff
    public required string Email { get; set; }
    public string? Department { get; set; }
    
    // Navigation properties
    public ICollection<Asset> Assets { get; set; } = new List<Asset>();
    public ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();
}
