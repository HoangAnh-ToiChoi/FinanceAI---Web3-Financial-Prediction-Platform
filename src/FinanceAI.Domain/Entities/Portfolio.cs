using FinanceAI.Domain.Exceptions;

namespace FinanceAI.Domain.Entities;

/// <summary>
/// Investment portfolio owned by a user.
/// TDD 3.2.2 — User 1—N Portfolio.
/// </summary>
public class Portfolio
{
    /// <summary>Primary key.</summary>
    public Guid Id { get; private set; }

    /// <summary>Foreign key → User.</summary>
    public Guid UserId { get; private set; }

    /// <summary>Portfolio display name (required).</summary>
    public string Name { get; private set; } = default!;

    /// <summary>Optional description.</summary>
    public string? Description { get; private set; }

    /// <summary>Total amount invested (default 0).</summary>
    public decimal TotalInvested { get; private set; }

    /// <summary>Timestamp when the portfolio was created (UTC).</summary>
    public DateTime CreatedAt { get; private set; }

    // ── Navigation Properties ──
    public ApplicationUser User { get; private set; } = default!;
    public ICollection<PortfolioHolding> Holdings { get; private set; } = new List<PortfolioHolding>();
    public ICollection<CryptoHolding> CryptoHoldings { get; private set; } = new List<CryptoHolding>();

    // EF Core requires parameterless constructor
    private Portfolio() { }

    public Portfolio(Guid userId, string name, string? description = null)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Portfolio name is required.");

        Id = Guid.NewGuid();
        UserId = userId;
        Name = name;
        Description = description;
        TotalInvested = 0m;
        CreatedAt = DateTime.UtcNow;
    }

    public void UpdateInfo(string name, string? description = null)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Portfolio name is required.");

        Name = name;
        Description = description;
    }

    public void AddInvestment(decimal amount)
    {
        if (amount <= 0)
            throw new DomainException("Investment amount must be positive.");

        TotalInvested += amount;
    }
}
