namespace FinanceAI.Application.DTOs.Market;

public sealed class StockProfileDto
{
    public string Ticker { get; init; } = string.Empty;

    public string CompanyName { get; init; } = string.Empty;

    public string Sector { get; init; } = string.Empty;

    public decimal CurrentPrice { get; init; }

    public decimal ChangePercentage { get; init; }
}
