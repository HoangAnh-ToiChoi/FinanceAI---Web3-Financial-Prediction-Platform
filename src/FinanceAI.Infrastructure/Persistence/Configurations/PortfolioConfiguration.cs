using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

/// <summary>
/// Fluent API configuration for Portfolio.
/// </summary>
public class PortfolioConfiguration : IEntityTypeConfiguration<Portfolio>
{
    public void Configure(EntityTypeBuilder<Portfolio> builder)
    {
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Name)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(p => p.Description)
            .HasColumnType("text");

        builder.Property(p => p.TotalInvested)
            .HasColumnType("decimal(18,4)")
            .HasDefaultValue(0m);

        builder.Property(p => p.CreatedAt)
            .HasColumnType("timestamptz")
            .HasDefaultValueSql("NOW()");

        builder.Property(p => p.UserId)
            .IsRequired();

        builder.HasMany(p => p.Holdings)
            .WithOne(h => h.Portfolio)
            .HasForeignKey(h => h.PortfolioId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(p => p.CryptoHoldings)
            .WithOne(c => c.Portfolio)
            .HasForeignKey(c => c.PortfolioId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
