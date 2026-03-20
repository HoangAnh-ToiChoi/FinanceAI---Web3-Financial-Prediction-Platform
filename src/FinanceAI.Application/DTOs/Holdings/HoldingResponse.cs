namespace FinanceAI.Application.DTOs.Holdings;

public sealed class HoldingResponse
{
    public string Id { get; init; } = string.Empty;
    public string AssetName { get; init; } = string.Empty;
    public decimal Quantity { get; init; }
    public decimal AverageBuyPrice { get; init; }
}
