using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Interfaces;

public interface IApplicationDbContext
{
    DbSet<Portfolio> Portfolios { get; }
    DbSet<PortfolioHolding> PortfolioHoldings { get; }
    DbSet<CryptoHolding> CryptoHoldings { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
