using FinanceAI.Application.Interfaces;
using FinanceAI.Application.Services;
using FinanceAI.Domain.Entities;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;

namespace FinanceAI.Application.Tests;

public class AuthServiceTests
{
    [Fact]
    public async Task LoginAsync_ThrowsUnauthorizedAccessException_WhenEmailNotFound()
    {
        var userManagerMock = CreateUserManagerMock();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();

        userManagerMock
            .Setup(manager => manager.FindByEmailAsync("missing@example.com"))
            .ReturnsAsync((ApplicationUser?)null);

        var service = new AuthService(userManagerMock.Object, tokenGeneratorMock.Object);

        Func<Task> act = async () => await service.LoginAsync("missing@example.com", "password");

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task LoginAsync_ThrowsUnauthorizedAccessException_WhenPasswordInvalid()
    {
        var userManagerMock = CreateUserManagerMock();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();
        var user = new ApplicationUser("Test User", "user@example.com", 20);

        userManagerMock
            .Setup(manager => manager.FindByEmailAsync("user@example.com"))
            .ReturnsAsync(user);
        userManagerMock
            .Setup(manager => manager.CheckPasswordAsync(user, "wrong-password"))
            .ReturnsAsync(false);

        var service = new AuthService(userManagerMock.Object, tokenGeneratorMock.Object);

        Func<Task> act = async () => await service.LoginAsync("user@example.com", "wrong-password");

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task LoginAsync_ReturnsToken_WhenCredentialsValid()
    {
        var userManagerMock = CreateUserManagerMock();
        var tokenGeneratorMock = new Mock<IJwtTokenGenerator>();
        var user = new ApplicationUser("Test User", "user@example.com", 20);

        userManagerMock
            .Setup(manager => manager.FindByEmailAsync("user@example.com"))
            .ReturnsAsync(user);
        userManagerMock
            .Setup(manager => manager.CheckPasswordAsync(user, "correct-password"))
            .ReturnsAsync(true);
        tokenGeneratorMock
            .Setup(generator => generator.GenerateToken(user))
            .Returns("issued-token");

        var service = new AuthService(userManagerMock.Object, tokenGeneratorMock.Object);

        var token = await service.LoginAsync("user@example.com", "correct-password");

        token.Should().Be("issued-token");
    }

    private static Mock<UserManager<ApplicationUser>> CreateUserManagerMock()
    {
        var store = new Mock<IUserStore<ApplicationUser>>();
        return new Mock<UserManager<ApplicationUser>>(
            store.Object,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            new Mock<ILogger<UserManager<ApplicationUser>>>().Object);
    }
}
