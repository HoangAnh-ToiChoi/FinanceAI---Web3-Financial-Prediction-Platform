namespace FinanceAI.Application.DTOs.Holdings;

public sealed class HoldingResponse
{
    public Guid Id { get; init; }
    public string AssetName { get; init; } = string.Empty;
    public decimal Quantity { get; init; }
    public decimal AverageBuyPrice { get; init; }
}
