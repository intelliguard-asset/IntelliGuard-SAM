namespace IntelliGuard.API.Models;

public class User
{
    public int UserId { get; set; }
    public required string FullName { get; set; }
    public required string Username { get; set; }
    public required string PasswordHash { get; set; }
    public required string Role { get; set; }
    public string? Email { get; set; }
    public string? Department { get; set; }
    public string? Location { get; set; }

    public ICollection<Asset> Assets { get; set; } = new List<Asset>();
    public ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();
}
