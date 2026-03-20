using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FinanceAI.Infrastructure.Persistence.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("User");

        builder.HasKey(entity => entity.Id);

        builder.Property(entity => entity.Id)
            .HasColumnName("id")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Email)
            .HasColumnName("email")
            .HasColumnType("text")
            .IsRequired();

        builder.Property(entity => entity.Password)
            .HasColumnName("password")
            .HasColumnType("text");

        builder.Property(entity => entity.Name)
            .HasColumnName("name")
            .HasColumnType("text");

        builder.Property(entity => entity.Image)
            .HasColumnName("image")
            .HasColumnType("text");

        builder.Property(entity => entity.Provider)
            .HasColumnName("provider")
            .HasColumnType("text");

        builder.Property(entity => entity.ProviderId)
            .HasColumnName("providerId")
            .HasColumnType("text");

        builder.Property(entity => entity.CreatedAt)
            .HasColumnName("createdAt")
            .HasDefaultValueSql("NOW()")
            .IsRequired();

        builder.Property(entity => entity.UpdatedAt)
            .HasColumnName("updatedAt")
            .IsRequired();

        builder.HasIndex(entity => entity.Email)
            .IsUnique();

        builder.HasIndex(entity => new { entity.Provider, entity.ProviderId });

        builder.HasMany(entity => entity.Portfolios)
            .WithOne(entity => entity.User)
            .HasForeignKey(entity => entity.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(entity => entity.Alerts)
            .WithOne(entity => entity.User)
            .HasForeignKey(entity => entity.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
