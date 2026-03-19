namespace FinanceAI.Application.DTOs.Market;

public sealed class HistoricalDataDto
{
    public DateTime Date { get; init; }

    public decimal Open { get; init; }

    public decimal High { get; init; }

    public decimal Low { get; init; }

    public decimal Close { get; init; }

    public long Volume { get; init; }
}
