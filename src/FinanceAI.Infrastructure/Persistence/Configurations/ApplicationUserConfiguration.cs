using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

/// <summary>
/// Fluent API configuration for ApplicationUser — TDD 3.2.1.
/// </summary>
public class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
    {
        // FullName: VARCHAR(100) NOT NULL
        builder.Property(u => u.FullName)
            .HasMaxLength(100)
            .IsRequired();

        // AvatarUrl: TEXT NULLABLE
        builder.Property(u => u.AvatarUrl)
            .HasColumnType("text");

        // Provider: ENUM stored as string, DEFAULT 'Local'
        builder.Property(u => u.Provider)
            .HasConversion<string>()
            .HasMaxLength(20)
            .HasDefaultValue(Domain.Enums.AuthProvider.Local);

        // IsVerified: BOOLEAN DEFAULT false
        builder.Property(u => u.IsVerified)
            .HasDefaultValue(false);

        // CreatedAt: TIMESTAMPTZ DEFAULT NOW()
        builder.Property(u => u.CreatedAt)
            .HasColumnType("timestamptz")
            .HasDefaultValueSql("NOW()");

        // Age: integer (no special constraint beyond entity validation)
        builder.Property(u => u.Age);

        // Address: nullable text
        builder.Property(u => u.Address)
            .HasColumnType("text");

        // IsBanned / BanReason
        builder.Property(u => u.IsBanned)
            .HasDefaultValue(false);

        builder.Property(u => u.BanReason)
            .HasColumnType("text");

        // Navigation: User 1—N Portfolio
        builder.HasMany(u => u.Portfolios)
            .WithOne(p => p.User)
            .HasForeignKey(p => p.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
