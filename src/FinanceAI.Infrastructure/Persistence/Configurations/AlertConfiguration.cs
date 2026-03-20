using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

public class AlertConfiguration : IEntityTypeConfiguration<Alert>
{
    public void Configure(EntityTypeBuilder<Alert> builder)
    {
        builder.ToTable("Alert");

        builder.HasKey(entity => entity.Id);

        builder.Property(entity => entity.Id)
            .HasColumnName("id")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.UserId)
            .HasColumnName("userId")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Ticker)
            .HasColumnName("ticker")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Condition)
            .HasColumnName("condition")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.TargetPrice)
            .HasColumnName("targetPrice")
            .HasPrecision(15, 4)
            .IsRequired();

        builder.Property(entity => entity.Enabled)
            .HasColumnName("enabled")
            .HasDefaultValue(true)
            .IsRequired();

        builder.Property(entity => entity.Triggered)
            .HasColumnName("triggered")
            .HasDefaultValue(false)
            .IsRequired();

        builder.Property(entity => entity.TriggeredAt)
            .HasColumnName("triggeredAt");

        builder.Property(entity => entity.CreatedAt)
            .HasColumnName("createdAt")
            .HasDefaultValueSql("NOW()")
            .IsRequired();

        builder.Property(entity => entity.UpdatedAt)
            .HasColumnName("updatedAt")
            .IsRequired();

        builder.HasIndex(entity => entity.UserId);

        builder.HasIndex(entity => new { entity.Ticker, entity.Enabled });

        builder.HasOne(entity => entity.User)
            .WithMany(entity => entity.Alerts)
            .HasForeignKey(entity => entity.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
