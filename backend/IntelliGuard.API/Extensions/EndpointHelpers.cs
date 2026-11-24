using System.Text.Json;

namespace IntelliGuard.API.Extensions;

internal static class EndpointHelpers
{
    public static bool HasProperty(JsonElement element, string name) =>
        element.ValueKind == JsonValueKind.Object &&
        element.EnumerateObject().Any(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase));

    public static string? BlankToNull(string? value)
    {
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }
}
