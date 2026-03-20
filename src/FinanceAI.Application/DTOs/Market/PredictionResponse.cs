namespace FinanceAI.Application.DTOs.Market;

public sealed class PredictionResponse
{
    public string Ticker { get; init; } = string.Empty;
    public IReadOnlyList<decimal> Predictions { get; init; } = Array.Empty<decimal>();
    public IReadOnlyList<string> Dates { get; init; } = Array.Empty<string>();
    public decimal Confidence { get; init; }
    public string ModelType { get; init; } = string.Empty;
    public decimal CurrentPrice { get; init; }
    public PredictionTechnicalIndicatorsResponse TechnicalIndicators { get; init; } = new();
    public string Timestamp { get; init; } = string.Empty;
    public string Direction { get; init; } = "neutral";
    public decimal PredictedPrice { get; init; }
}

public sealed class PredictionTechnicalIndicatorsResponse
{
    public decimal Rsi { get; init; }
    public decimal Macd { get; init; }
    public decimal MacdSignal { get; init; }
    public decimal BbUpper { get; init; }
    public decimal BbLower { get; init; }
    public decimal Sma20 { get; init; }
    public decimal Sma50 { get; init; }
    public decimal Atr { get; init; }
}
