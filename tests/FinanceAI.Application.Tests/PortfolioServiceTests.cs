using FinanceAI.Application.DTOs.Portfolio;
using FinanceAI.Application.Services;
using FinanceAI.Domain.Entities;
using FinanceAI.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Tests;

public class PortfolioServiceTests
{
    [Fact]
    public async Task CreatePortfolioAsync_CreatesPortfolioAndReturnsResponseDto()
    {
        await using var dbContext = CreateDbContext();
        var user = new User { Id = Guid.NewGuid().ToString(), Name = "Portfolio User", Email = "portfolio.user@example.com" };
        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync();

        var service = new PortfolioService(dbContext);
        var request = new CreatePortfolioRequest
        {
            Name = " Long-Term Wealth ",
            Description = " Core holdings for retirement "
        };
        var beforeCreate = DateTime.UtcNow;

        var response = await service.CreatePortfolioAsync(user.Id, request);

        var savedPortfolio = await dbContext.Portfolios.SingleAsync();

        response.Id.Should().Be(savedPortfolio.Id);
        response.Name.Should().Be("Long-Term Wealth");
        response.Description.Should().Be("Core holdings for retirement");
        response.TotalInvested.Should().Be(0m);
        response.CreatedAt.Should().BeOnOrAfter(beforeCreate.AddSeconds(-1));

        savedPortfolio.UserId.Should().Be(user.Id);
        savedPortfolio.Name.Should().Be(response.Name);
        savedPortfolio.Description.Should().Be(response.Description);
        savedPortfolio.CreatedAt.Should().Be(response.CreatedAt);
    }

    [Fact]
    public async Task GetUserPortfoliosAsync_ReturnsOnlyPortfoliosBelongingToRequestedUser()
    {
        await using var dbContext = CreateDbContext();
        var user = new User { Id = Guid.NewGuid().ToString(), Name = "Primary User", Email = "primary.user@example.com" };
        var otherUser = new User { Id = Guid.NewGuid().ToString(), Name = "Other User", Email = "other.user@example.com" };

        dbContext.Users.AddRange(user, otherUser);

        var userPortfolioOne = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = user.Id, Name = "Growth", Description = "US equities" };
        var userPortfolioTwo = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = user.Id, Name = "Crypto", Description = "Web3 positions" };
        var otherUserPortfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = otherUser.Id, Name = "Hidden", Description = "Should not be returned" };

        dbContext.Portfolios.AddRange(userPortfolioOne, userPortfolioTwo, otherUserPortfolio);
        await dbContext.SaveChangesAsync();

        var service = new PortfolioService(dbContext);

        var responses = await service.GetUserPortfoliosAsync(user.Id);

        responses.Should().HaveCount(2);
        responses.Should().OnlyContain(response => response.Id == userPortfolioOne.Id || response.Id == userPortfolioTwo.Id);
        responses.Should().NotContain(response => response.Id == otherUserPortfolio.Id);
        responses.Select(response => response.Name).Should().BeEquivalentTo(["Growth", "Crypto"]);
        responses.Select(response => response.Description).Should().BeEquivalentTo(["US equities", "Web3 positions"]);
        responses.Should().OnlyContain(response => response.TotalInvested == 0m);
    }

    private static ApplicationDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ApplicationDbContext(options);
    }
}
