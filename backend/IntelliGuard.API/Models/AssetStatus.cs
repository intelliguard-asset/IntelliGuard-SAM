namespace IntelliGuard.API.Models;

public static class AssetStatus
{
    public const string Active = "Active";
    public const string Stolen = "Stolen";
    public const string Maintenance = "Maintenance";

    private static readonly HashSet<string> Allowed = new(StringComparer.OrdinalIgnoreCase)
    {
        Active,
        Stolen,
        Maintenance
    };

    public static bool IsAllowed(string status) => Allowed.Contains(status);
}
