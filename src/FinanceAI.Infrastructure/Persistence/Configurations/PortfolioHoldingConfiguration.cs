using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

/// <summary>
/// Fluent API configuration for PortfolioHolding (stock).
/// </summary>
public class PortfolioHoldingConfiguration : IEntityTypeConfiguration<PortfolioHolding>
{
    public void Configure(EntityTypeBuilder<PortfolioHolding> builder)
    {
        builder.HasKey(h => h.Id);

        builder.Property(h => h.Ticker)
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(h => h.Quantity)
            .HasColumnType("decimal(18,4)")
            .IsRequired();

        builder.Property(h => h.AverageBuyPrice)
            .HasColumnType("decimal(18,4)")
            .IsRequired();

        builder.Property(h => h.AddedAt)
            .HasColumnType("timestamptz")
            .HasDefaultValueSql("NOW()");

        builder.Property(h => h.PortfolioId).IsRequired();
    }
}
