using Microsoft.EntityFrameworkCore;
using IntelliGuard.API.Models;

namespace IntelliGuard.API.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users { get; set; }
    public DbSet<Asset> Assets { get; set; }
    public DbSet<AuditLog> AuditLogs { get; set; }
    public DbSet<Invoice> Invoices { get; set; }
    public DbSet<WindowsAgent> WindowsAgents { get; set; }
    public DbSet<Command> Commands { get; set; }
    public DbSet<HealthReport> HealthReports { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.UserId);
            entity.HasIndex(e => e.Username).IsUnique();
            entity.HasIndex(e => e.Email).IsUnique();
        });

        // Asset configuration
        modelBuilder.Entity<Asset>(entity =>
        {
            entity.HasKey(e => e.AssetId);
            entity.HasIndex(e => e.SerialNumber).IsUnique();
            
            entity.HasOne(e => e.AssignedUser)
                .WithMany(u => u.Assets)
                .HasForeignKey(e => e.AssignedUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // AuditLog configuration
        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(e => e.LogId);
            
            entity.HasOne(e => e.Asset)
                .WithMany(a => a.AuditLogs)
                .HasForeignKey(e => e.AssetId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Invoice configuration
        modelBuilder.Entity<Invoice>(entity =>
        {
            entity.HasKey(e => e.InvoiceId);
            entity.Property(e => e.TotalAmount).HasPrecision(18, 2);
            
            entity.HasOne(e => e.User)
                .WithMany(u => u.Invoices)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // WindowsAgent configuration
        modelBuilder.Entity<WindowsAgent>(entity =>
        {
            entity.HasKey(e => e.AgentId);
            
            entity.HasOne(e => e.Asset)
                .WithOne(a => a.WindowsAgent)
                .HasForeignKey<WindowsAgent>(e => e.AssetId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Command configuration
        modelBuilder.Entity<Command>(entity =>
        {
            entity.HasKey(e => e.CommandId);
            
            entity.HasOne(e => e.Agent)
                .WithMany(a => a.Commands)
                .HasForeignKey(e => e.AgentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // HealthReport configuration
        modelBuilder.Entity<HealthReport>(entity =>
        {
            entity.HasKey(e => e.ReportId);
            
            entity.HasOne(e => e.Asset)
                .WithMany(a => a.HealthReports)
                .HasForeignKey(e => e.AssetId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
