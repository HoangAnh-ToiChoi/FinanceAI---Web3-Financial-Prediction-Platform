using System.Text.RegularExpressions;
using FinanceAI.Domain.Enums;
using FinanceAI.Domain.Exceptions;
using Microsoft.AspNetCore.Identity;

namespace FinanceAI.Domain.Entities;

/// <summary>
/// Core user entity for the FinanceAI platform.
/// Inherits ASP.NET Core Identity for auth, adds domain-specific properties
/// with strict encapsulation and validation.
/// </summary>
public class ApplicationUser : IdentityUser<Guid>
{
    // Regex: basic email format — sufficient for domain-level guard.
    private static readonly Regex EmailRegex = new(
        @"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    /// <summary>Full display name (required, non-empty).</summary>
    public string FullName { get; private set; } = default!;

    /// <summary>User's age — must be ≥ 18 (Fintech rule).</summary>
    public int Age { get; private set; }

    /// <summary>Optional mailing / residential address.</summary>
    public string? Address { get; private set; }

    /// <summary>URL ảnh đại diện (nullable).</summary>
    public string? AvatarUrl { get; private set; }

    /// <summary>Authentication provider: Local or Google.</summary>
    public AuthProvider Provider { get; private set; }

    /// <summary>Whether the user's email has been verified.</summary>
    public bool IsVerified { get; private set; }

    /// <summary>Timestamp when the account was created (UTC).</summary>
    public DateTime CreatedAt { get; private set; }

    /// <summary>Whether the user account is banned.</summary>
    public bool IsBanned { get; private set; }

    /// <summary>Reason for the ban (required when IsBanned is true).</summary>
    public string? BanReason { get; private set; }

    // ── Navigation Properties ──
    /// <summary>Portfolios owned by this user (1-N).</summary>
    public ICollection<Portfolio> Portfolios { get; private set; } = new List<Portfolio>();

    // ── EF Core / Identity requires a parameterless constructor ──
    private ApplicationUser() { }

    /// <summary>
    /// Creates a new <see cref="ApplicationUser"/> with validated inputs.
    /// </summary>
    /// <param name="fullName">Non-empty display name.</param>
    /// <param name="email">Valid email address.</param>
    /// <param name="age">Must be ≥ 18.</param>
    /// <param name="address">Optional address.</param>
    /// <exception cref="DomainException">Thrown if any invariant is violated.</exception>
    public ApplicationUser(string fullName, string email, int age, string? address = null)
    {
        ValidateFullName(fullName);
        ValidateEmail(email);
        ValidateAge(age);

        Id = Guid.NewGuid();
        FullName = fullName;
        Email = email;
        UserName = email; // Identity uses UserName for login
        Age = age;
        Address = address;
        AvatarUrl = null;
        Provider = AuthProvider.Local;
        IsVerified = false;
        CreatedAt = DateTime.UtcNow;
        IsBanned = false;
        BanReason = null;
    }

    // ── Public domain methods ──

    /// <summary>
    /// Updates mutable profile fields after re-validation.
    /// </summary>
    public void UpdateProfile(string fullName, int age, string? address = null)
    {
        ValidateFullName(fullName);
        ValidateAge(age);

        FullName = fullName;
        Age = age;
        Address = address;
    }

    /// <summary>
    /// Updates the avatar URL.
    /// </summary>
    public void SetAvatarUrl(string? avatarUrl) => AvatarUrl = avatarUrl;

    /// <summary>
    /// Marks the user's email as verified.
    /// </summary>
    public void VerifyEmail() => IsVerified = true;

    /// <summary>
    /// Bans the user account. A non-empty reason is mandatory.
    /// </summary>
    /// <exception cref="DomainException">Thrown if <paramref name="reason"/> is null or empty.</exception>
    public void BanUser(string reason)
    {
        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainException("Ban reason is required and cannot be empty.");

        IsBanned = true;
        BanReason = reason;
    }

    // ── Private validation helpers ──

    private static void ValidateFullName(string fullName)
    {
        if (string.IsNullOrWhiteSpace(fullName))
            throw new DomainException("FullName is required and cannot be empty.");
    }

    private static void ValidateEmail(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new DomainException("Email is required and cannot be empty.");

        if (!EmailRegex.IsMatch(email))
            throw new DomainException($"Email '{email}' has an invalid format.");
    }

    private static void ValidateAge(int age)
    {
        if (age < 18)
            throw new DomainException("User must be at least 18 years old (Fintech regulation).");
    }
}
