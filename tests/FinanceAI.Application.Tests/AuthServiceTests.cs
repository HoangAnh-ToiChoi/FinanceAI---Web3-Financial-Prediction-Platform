using FinanceAI.Application.DTOs.Auth;
using FinanceAI.Application.Interfaces;
using FinanceAI.Application.Services;
using FinanceAI.Domain.Entities;
using FinanceAI.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Moq;

namespace FinanceAI.Application.Tests;

public class AuthServiceTests
{
    [Fact]
    public async Task LoginAsync_ThrowsUnauthorizedAccessException_WhenEmailNotFound()
    {
        await using var context = CreateDbContext();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();
        var service = new AuthService(context, tokenGeneratorMock.Object);

        Func<Task> act = async () => await service.LoginAsync("missing@example.com", "password");

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task LoginAsync_ThrowsUnauthorizedAccessException_WhenPasswordInvalid()
    {
        await using var context = CreateDbContext();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();

        context.Users.Add(new User
        {
            Email = "user@example.com",
            Password = BCrypt.Net.BCrypt.HashPassword("correct-password"),
            Name = "Test User",
            Provider = "credentials"
        });
        await context.SaveChangesAsync();

        var service = new AuthService(context, tokenGeneratorMock.Object);

        Func<Task> act = async () => await service.LoginAsync("user@example.com", "wrong-password");

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task LoginAsync_ReturnsToken_WhenCredentialsValid()
    {
        await using var context = CreateDbContext();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();
        var user = new User
        {
            Email = "user@example.com",
            Password = BCrypt.Net.BCrypt.HashPassword("correct-password"),
            Name = "Test User",
            Provider = "credentials"
        };

        context.Users.Add(user);
        await context.SaveChangesAsync();

        tokenGeneratorMock
            .Setup(generator => generator.GenerateToken(It.Is<User>(entity => entity.Email == user.Email)))
            .Returns("issued-token");

        var service = new AuthService(context, tokenGeneratorMock.Object);

        var token = await service.LoginAsync("user@example.com", "correct-password");

        token.Should().Be("issued-token");
    }

    [Fact]
    public async Task RegisterAsync_PersistsUserWithHashedPassword()
    {
        await using var context = CreateDbContext();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();
        var service = new AuthService(context, tokenGeneratorMock.Object);

        await service.RegisterAsync(new RegisterRequest
        {
            FullName = "Test User",
            Email = "user@example.com",
            Password = "secret-password"
        });

        var savedUser = await context.Users.SingleAsync(user => user.Email == "user@example.com");
        savedUser.Name.Should().Be("Test User");
        savedUser.Provider.Should().Be("credentials");
        savedUser.Password.Should().NotBeNullOrWhiteSpace();
        BCrypt.Net.BCrypt.Verify("secret-password", savedUser.Password!).Should().BeTrue();
    }

    private static ApplicationDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ApplicationDbContext(options);
    }
}
