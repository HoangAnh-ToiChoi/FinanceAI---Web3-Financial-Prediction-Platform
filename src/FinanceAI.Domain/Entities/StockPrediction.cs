using FinanceAI.Domain.Enums;
using FinanceAI.Domain.Exceptions;

namespace FinanceAI.Domain.Entities;

/// <summary>
/// AI-generated stock price prediction — TDD 3.2.3.
/// StockPrediction N—1 Stock (via Ticker).
/// </summary>
public class StockPrediction
{
    public Guid Id { get; private set; }

    /// <summary>Stock ticker symbol (FK → Stocks.Ticker conceptually).</summary>
    public string Ticker { get; private set; } = default!;

    /// <summary>Target prediction date (T+N).</summary>
    public DateTime PredictedFor { get; private set; }

    /// <summary>Predicted price value.</summary>
    public decimal PredictedPrice { get; private set; }

    /// <summary>Confidence level [0.0 – 1.0].</summary>
    public decimal Confidence { get; private set; }

    /// <summary>Predicted direction: Up, Down, or Neutral.</summary>
    public PredictionDirection Direction { get; private set; }

    /// <summary>MLflow model version identifier.</summary>
    public string ModelVersion { get; private set; } = default!;

    private StockPrediction() { }

    public StockPrediction(string ticker, DateTime predictedFor, decimal predictedPrice,
        decimal confidence, PredictionDirection direction, string modelVersion)
    {
        if (string.IsNullOrWhiteSpace(ticker))
            throw new DomainException("Ticker is required.");
        if (predictedPrice < 0)
            throw new DomainException("Predicted price cannot be negative.");
        if (confidence < 0m || confidence > 1m)
            throw new DomainException("Confidence must be between 0.0 and 1.0.");
        if (string.IsNullOrWhiteSpace(modelVersion))
            throw new DomainException("Model version is required.");

        Id = Guid.NewGuid();
        Ticker = ticker.ToUpperInvariant();
        PredictedFor = predictedFor;
        PredictedPrice = predictedPrice;
        Confidence = confidence;
        Direction = direction;
        ModelVersion = modelVersion;
    }
}
