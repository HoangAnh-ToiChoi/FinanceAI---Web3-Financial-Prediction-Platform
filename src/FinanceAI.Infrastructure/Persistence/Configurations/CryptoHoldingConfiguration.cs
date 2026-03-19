using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

/// <summary>
/// Fluent API configuration for CryptoHolding (Web3 token).
/// </summary>
public class CryptoHoldingConfiguration : IEntityTypeConfiguration<CryptoHolding>
{
    public void Configure(EntityTypeBuilder<CryptoHolding> builder)
    {
        builder.HasKey(c => c.Id);

        builder.Property(c => c.ContractAddress)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(c => c.ChainId)
            .IsRequired();

        builder.Property(c => c.Symbol)
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(c => c.Quantity)
            .HasColumnType("decimal(18,4)")
            .IsRequired();

        builder.Property(c => c.AverageBuyPrice)
            .HasColumnType("decimal(18,4)")
            .IsRequired();

        builder.Property(c => c.AddedAt)
            .HasColumnType("timestamptz")
            .HasDefaultValueSql("NOW()");

        builder.Property(c => c.PortfolioId).IsRequired();
    }
}
