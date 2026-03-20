namespace FinanceAI.Domain.Entities;

public class Holding : BaseEntity
{
    public string PortfolioId { get; set; } = string.Empty;
    public string Ticker { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal AvgPrice { get; set; }
    public string Type { get; set; } = string.Empty;

    public virtual Portfolio Portfolio { get; set; } = default!;
}
