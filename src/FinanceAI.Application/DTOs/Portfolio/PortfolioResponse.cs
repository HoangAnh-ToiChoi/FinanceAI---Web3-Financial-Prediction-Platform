namespace FinanceAI.Application.DTOs.Portfolio;

public sealed class PortfolioResponse
{
    public string Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal TotalInvested { get; init; }
    public DateTime CreatedAt { get; init; }
}
