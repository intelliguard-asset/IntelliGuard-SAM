using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace IntelliGuard.API.Extensions;

public sealed class BlankNullableDateTimeConverter : JsonConverter<DateTime?>
{
    public override DateTime? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.Null)
            return null;

        if (reader.TokenType != JsonTokenType.String)
            throw new JsonException();

        var text = reader.GetString();
        if (string.IsNullOrWhiteSpace(text)
            || string.Equals(text, "yyyy-mm-dd", StringComparison.OrdinalIgnoreCase))
            return null;

        if (!DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var parsed))
            throw new JsonException();

        return parsed;
    }

    public override void Write(Utf8JsonWriter writer, DateTime? value, JsonSerializerOptions options)
    {
        if (value is null)
            writer.WriteNullValue();
        else
            writer.WriteStringValue(value.Value);
    }
}
