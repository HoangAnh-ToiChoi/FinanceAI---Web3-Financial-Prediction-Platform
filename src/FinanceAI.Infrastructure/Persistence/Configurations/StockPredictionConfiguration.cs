using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

/// <summary>
/// Fluent API configuration for StockPrediction — TDD 3.2.3.
/// </summary>
public class StockPredictionConfiguration : IEntityTypeConfiguration<StockPrediction>
{
    public void Configure(EntityTypeBuilder<StockPrediction> builder)
    {
        builder.HasKey(s => s.Id);

        // Ticker: VARCHAR(20) — conceptual FK to Stocks
        builder.Property(s => s.Ticker)
            .HasMaxLength(20)
            .IsRequired();

        // PredictedFor: DATE NOT NULL
        builder.Property(s => s.PredictedFor)
            .HasColumnType("date")
            .IsRequired();

        // PredictedPrice: DECIMAL(18,4) NOT NULL
        builder.Property(s => s.PredictedPrice)
            .HasColumnType("decimal(18,4)")
            .IsRequired();

        // Confidence: DECIMAL(5,4) NOT NULL — range [0.0000 – 1.0000]
        builder.Property(s => s.Confidence)
            .HasColumnType("decimal(5,4)")
            .IsRequired();

        // Direction: ENUM stored as string NOT NULL
        builder.Property(s => s.Direction)
            .HasConversion<string>()
            .HasMaxLength(10)
            .IsRequired();

        // ModelVersion: VARCHAR(50) NOT NULL
        builder.Property(s => s.ModelVersion)
            .HasMaxLength(50)
            .IsRequired();
    }
}
