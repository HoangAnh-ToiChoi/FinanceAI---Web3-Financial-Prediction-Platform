using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Interfaces;

public interface IApplicationDbContext
{
    DbSet<User> Users { get; }
    DbSet<Portfolio> Portfolios { get; }
    DbSet<Holding> Holdings { get; }
    DbSet<Alert> Alerts { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
