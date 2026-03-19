using FinanceAI.Domain.Exceptions;

namespace FinanceAI.Domain.Entities;

/// <summary>
/// Stock holding within a portfolio.
/// Portfolio 1—N PortfolioHolding.
/// </summary>
public class PortfolioHolding
{
    public Guid Id { get; private set; }

    /// <summary>Foreign key → Portfolio.</summary>
    public Guid PortfolioId { get; private set; }

    /// <summary>Stock ticker symbol (e.g. "AAPL", "VNM").</summary>
    public string Ticker { get; private set; } = default!;

    /// <summary>Number of shares held.</summary>
    public decimal Quantity { get; private set; }

    /// <summary>Average purchase price per share.</summary>
    public decimal AverageBuyPrice { get; private set; }

    /// <summary>When the holding was added.</summary>
    public DateTime AddedAt { get; private set; }

    // Navigation
    public Portfolio Portfolio { get; private set; } = default!;

    private PortfolioHolding() { }

    public PortfolioHolding(Guid portfolioId, string ticker, decimal quantity, decimal averageBuyPrice)
    {
        if (string.IsNullOrWhiteSpace(ticker))
            throw new DomainException("Ticker is required.");
        if (quantity <= 0)
            throw new DomainException("Quantity must be positive.");
        if (averageBuyPrice < 0)
            throw new DomainException("Average buy price cannot be negative.");

        Id = Guid.NewGuid();
        PortfolioId = portfolioId;
        Ticker = ticker.ToUpperInvariant();
        Quantity = quantity;
        AverageBuyPrice = averageBuyPrice;
        AddedAt = DateTime.UtcNow;
    }
}
