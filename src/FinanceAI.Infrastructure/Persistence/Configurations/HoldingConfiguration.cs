using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

public class HoldingConfiguration : IEntityTypeConfiguration<Holding>
{
    public void Configure(EntityTypeBuilder<Holding> builder)
    {
        builder.ToTable("Holding");

        builder.HasKey(entity => entity.Id);

        builder.Property(entity => entity.Id)
            .HasColumnName("id")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.PortfolioId)
            .HasColumnName("portfolioId")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Ticker)
            .HasColumnName("ticker")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Name)
            .HasColumnName("name")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Quantity)
            .HasColumnName("quantity")
            .HasPrecision(15, 4)
            .IsRequired();

        builder.Property(entity => entity.AvgPrice)
            .HasColumnName("avgPrice")
            .HasPrecision(15, 4)
            .IsRequired();

        builder.Property(entity => entity.Type)
            .HasColumnName("type")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.CreatedAt)
            .HasColumnName("createdAt")
            .HasDefaultValueSql("NOW()")
            .IsRequired();

        builder.Property(entity => entity.UpdatedAt)
            .HasColumnName("updatedAt")
            .IsRequired();

        builder.HasIndex(entity => entity.PortfolioId);

        builder.HasOne(entity => entity.Portfolio)
            .WithMany(entity => entity.Holdings)
            .HasForeignKey(entity => entity.PortfolioId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
