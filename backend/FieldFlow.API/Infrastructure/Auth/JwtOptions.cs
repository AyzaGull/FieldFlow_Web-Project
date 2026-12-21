namespace FieldFlow.API.Infrastructure.Auth;

public sealed class JwtOptions
{
    public const string Section = "Jwt";
    public string Issuer { get; set; } = "FieldFlow";
    public string Audience { get; set; } = "FieldFlowClients";
    public string SigningKey { get; set; } = "";
    public int ExpiryMinutes { get; set; } = 480;
}
