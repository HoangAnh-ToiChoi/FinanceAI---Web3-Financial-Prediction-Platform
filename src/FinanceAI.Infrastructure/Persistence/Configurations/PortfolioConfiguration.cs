using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

public class PortfolioConfiguration : IEntityTypeConfiguration<Portfolio>
{
    public void Configure(EntityTypeBuilder<Portfolio> builder)
    {
        builder.ToTable("Portfolio");

        builder.HasKey(entity => entity.Id);

        builder.Property(entity => entity.Id)
            .HasColumnName("id")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.UserId)
            .HasColumnName("userId")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Name)
            .HasColumnName("name")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Description)
            .HasColumnName("description")
            .HasColumnType("text");

        builder.Property(entity => entity.CreatedAt)
            .HasColumnName("createdAt")
            .HasDefaultValueSql("NOW()")
            .IsRequired();

        builder.Property(entity => entity.UpdatedAt)
            .HasColumnName("updatedAt")
            .IsRequired();

        builder.HasOne(entity => entity.User)
            .WithMany(entity => entity.Portfolios)
            .HasForeignKey(entity => entity.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(entity => entity.Holdings)
            .WithOne(entity => entity.Portfolio)
            .HasForeignKey(entity => entity.PortfolioId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
