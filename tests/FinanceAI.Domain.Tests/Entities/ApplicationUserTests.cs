using FinanceAI.Domain.Entities;
using FinanceAI.Domain.Exceptions;
using FluentAssertions;

namespace FinanceAI.Domain.Tests.Entities;

public class ApplicationUserTests
{
    // ─────────────────────────────────────────────
    //  Constructor — Failure Scenarios
    // ─────────────────────────────────────────────

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_NullOrEmptyFullName_ThrowsDomainException(string? fullName)
    {
        // Act
        var act = () => new ApplicationUser(fullName!, "test@example.com", 20);

        // Assert
        act.Should().Throw<DomainException>()
            .WithMessage("*FullName*");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_NullOrEmptyEmail_ThrowsDomainException(string? email)
    {
        var act = () => new ApplicationUser("John Doe", email!, 20);

        act.Should().Throw<DomainException>()
            .WithMessage("*Email*");
    }

    [Theory]
    [InlineData("not-an-email")]
    [InlineData("missing@tld")]
    [InlineData("@no-local.com")]
    public void Constructor_InvalidEmailFormat_ThrowsDomainException(string email)
    {
        var act = () => new ApplicationUser("John Doe", email, 20);

        act.Should().Throw<DomainException>()
            .WithMessage("*invalid format*");
    }

    [Theory]
    [InlineData(0)]
    [InlineData(10)]
    [InlineData(17)]
    [InlineData(-1)]
    public void Constructor_AgeLessThan18_ThrowsDomainException(int age)
    {
        var act = () => new ApplicationUser("John Doe", "john@example.com", age);

        act.Should().Throw<DomainException>()
            .WithMessage("*at least 18*");
    }

    // ─────────────────────────────────────────────
    //  Constructor — Success Scenario
    // ─────────────────────────────────────────────

    [Fact]
    public void Constructor_ValidInput_CreatesUserWithCorrectProperties()
    {
        // Act
        var user = new ApplicationUser("Jane Doe", "jane@financeai.com", 25, "123 Main St");

        // Assert
        user.FullName.Should().Be("Jane Doe");
        user.Email.Should().Be("jane@financeai.com");
        user.Age.Should().Be(25);
        user.Address.Should().Be("123 Main St");
        user.IsBanned.Should().BeFalse();
        user.BanReason.Should().BeNull();
        user.Id.Should().NotBeEmpty();
    }

    [Fact]
    public void Constructor_MinimumValidAge_Succeeds()
    {
        var act = () => new ApplicationUser("Edge Case", "edge@test.com", 18);

        act.Should().NotThrow();
    }

    // ─────────────────────────────────────────────
    //  UpdateProfile
    // ─────────────────────────────────────────────

    [Fact]
    public void UpdateProfile_ValidData_UpdatesProperties()
    {
        // Arrange
        var user = new ApplicationUser("Old Name", "user@test.com", 20, "Old Address");

        // Act
        user.UpdateProfile("New Name", 30, "New Address");

        // Assert
        user.FullName.Should().Be("New Name");
        user.Age.Should().Be(30);
        user.Address.Should().Be("New Address");
    }

    [Fact]
    public void UpdateProfile_EmptyFullName_ThrowsDomainException()
    {
        var user = new ApplicationUser("Name", "user@test.com", 20);

        var act = () => user.UpdateProfile("", 20);

        act.Should().Throw<DomainException>()
            .WithMessage("*FullName*");
    }

    [Fact]
    public void UpdateProfile_AgeLessThan18_ThrowsDomainException()
    {
        var user = new ApplicationUser("Name", "user@test.com", 20);

        var act = () => user.UpdateProfile("Name", 15);

        act.Should().Throw<DomainException>()
            .WithMessage("*at least 18*");
    }

    // ─────────────────────────────────────────────
    //  BanUser
    // ─────────────────────────────────────────────

    [Fact]
    public void BanUser_WithValidReason_SetsIsBannedAndStoresReason()
    {
        // Arrange
        var user = new ApplicationUser("User", "user@test.com", 20);

        // Act
        user.BanUser("Violated terms of service");

        // Assert
        user.IsBanned.Should().BeTrue();
        user.BanReason.Should().Be("Violated terms of service");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void BanUser_EmptyOrNullReason_ThrowsDomainException(string? reason)
    {
        var user = new ApplicationUser("User", "user@test.com", 20);

        var act = () => user.BanUser(reason!);

        act.Should().Throw<DomainException>()
            .WithMessage("*reason*");
    }

    // ─────────────────────────────────────────────
    //  Encapsulation — Properties are not publicly settable
    // ─────────────────────────────────────────────

    [Fact]
    public void Properties_HavePrivateSetters()
    {
        // Verify encapsulation via reflection
        var type = typeof(ApplicationUser);

        AssertPrivateSetter(type, nameof(ApplicationUser.FullName));
        AssertPrivateSetter(type, nameof(ApplicationUser.Age));
        AssertPrivateSetter(type, nameof(ApplicationUser.Address));
        AssertPrivateSetter(type, nameof(ApplicationUser.IsBanned));
        AssertPrivateSetter(type, nameof(ApplicationUser.BanReason));
    }

    private static void AssertPrivateSetter(Type type, string propertyName)
    {
        var property = type.GetProperty(propertyName);
        property.Should().NotBeNull($"property '{propertyName}' should exist");

        var setter = property!.GetSetMethod(nonPublic: true);
        setter.Should().NotBeNull($"property '{propertyName}' should have a setter");
        setter!.IsPublic.Should().BeFalse($"property '{propertyName}' setter must be private");
    }
}
