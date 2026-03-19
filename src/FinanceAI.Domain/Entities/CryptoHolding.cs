using FinanceAI.Domain.Exceptions;

namespace FinanceAI.Domain.Entities;

/// <summary>
/// Crypto/Web3 token holding within a portfolio.
/// Portfolio 1—N CryptoHolding.
/// </summary>
public class CryptoHolding
{
    public Guid Id { get; private set; }

    /// <summary>Foreign key → Portfolio.</summary>
    public Guid PortfolioId { get; private set; }

    /// <summary>Smart contract address of the token.</summary>
    public string ContractAddress { get; private set; } = default!;

    /// <summary>EVM chain ID (e.g. 1 = Ethereum, 56 = BSC).</summary>
    public int ChainId { get; private set; }

    /// <summary>Token symbol (e.g. "PEPE", "DOGE").</summary>
    public string Symbol { get; private set; } = default!;

    /// <summary>Amount of tokens held.</summary>
    public decimal Quantity { get; private set; }

    /// <summary>Average purchase price (USD).</summary>
    public decimal AverageBuyPrice { get; private set; }

    /// <summary>When the holding was added.</summary>
    public DateTime AddedAt { get; private set; }

    // Navigation
    public Portfolio Portfolio { get; private set; } = default!;

    private CryptoHolding() { }

    public CryptoHolding(Guid portfolioId, string contractAddress, int chainId, string symbol,
        decimal quantity, decimal averageBuyPrice)
    {
        if (string.IsNullOrWhiteSpace(contractAddress))
            throw new DomainException("Contract address is required.");
        if (string.IsNullOrWhiteSpace(symbol))
            throw new DomainException("Token symbol is required.");
        if (quantity <= 0)
            throw new DomainException("Quantity must be positive.");
        if (averageBuyPrice < 0)
            throw new DomainException("Average buy price cannot be negative.");

        Id = Guid.NewGuid();
        PortfolioId = portfolioId;
        ContractAddress = contractAddress;
        ChainId = chainId;
        Symbol = symbol.ToUpperInvariant();
        Quantity = quantity;
        AverageBuyPrice = averageBuyPrice;
        AddedAt = DateTime.UtcNow;
    }
}
