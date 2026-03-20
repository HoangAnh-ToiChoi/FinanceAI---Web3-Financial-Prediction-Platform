using FinanceAI.Application.DTOs.Holdings;
using FinanceAI.Application.Services;
using FinanceAI.Domain.Entities;
using FinanceAI.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Tests;

public class HoldingsServiceTests
{
    [Fact]
    public async Task AddStockToPortfolioAsync_AddsHoldingAndUpdatesPortfolioInvestment_WhenUserOwnsPortfolio()
    {
        await using var dbContext = CreateDbContext();
        var user = new User { Id = Guid.NewGuid().ToString(), Name = "Investor", Email = "investor.stock@example.com" };
        var portfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = user.Id, Name = "Growth", Description = "US equities" };

        dbContext.Users.Add(user);
        dbContext.Portfolios.Add(portfolio);
        await dbContext.SaveChangesAsync();

        var service = new HoldingsService(dbContext);
        var request = new AddStockRequest
        {
            Ticker = " aapl ",
            Quantity = 10m,
            AverageBuyPrice = 150m
        };

        var response = await service.AddStockToPortfolioAsync(portfolio.Id, user.Id, request);

        var savedHolding = await dbContext.Holdings.SingleAsync();
        var updatedPortfolio = await dbContext.Portfolios.SingleAsync();

        response.Id.Should().Be(savedHolding.Id);
        response.AssetName.Should().Be("AAPL");
        response.Quantity.Should().Be(10m);
        response.AverageBuyPrice.Should().Be(150m);

        savedHolding.PortfolioId.Should().Be(portfolio.Id);
        savedHolding.Ticker.Should().Be("AAPL");
    }

    [Fact]
    public async Task AddCryptoToPortfolioAsync_AddsHoldingAndUpdatesPortfolioInvestment_WhenUserOwnsPortfolio()
    {
        await using var dbContext = CreateDbContext();
        var user = new User { Id = Guid.NewGuid().ToString(), Name = "Crypto Investor", Email = "investor.crypto@example.com" };
        var portfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = user.Id, Name = "On-chain", Description = "Crypto positions" };

        dbContext.Users.Add(user);
        dbContext.Portfolios.Add(portfolio);
        await dbContext.SaveChangesAsync();

        var service = new HoldingsService(dbContext);
        var request = new AddCryptoRequest
        {
            ContractAddress = " 0xabc123 ",
            ChainId = 1,
            Symbol = " eth ",
            Quantity = 2m,
            AverageBuyPrice = 3500m
        };

        var response = await service.AddCryptoToPortfolioAsync(portfolio.Id, user.Id, request);

        var savedHolding = await dbContext.Holdings.SingleAsync();
        var updatedPortfolio = await dbContext.Portfolios.SingleAsync();

        response.Id.Should().Be(savedHolding.Id);
        response.AssetName.Should().Be("ETH");
        response.Quantity.Should().Be(2m);
        response.AverageBuyPrice.Should().Be(3500m);

        savedHolding.PortfolioId.Should().Be(portfolio.Id);
        savedHolding.Ticker.Should().Be("ETH");
        savedHolding.Name.Should().Be("ETH");
    }

    [Fact]
    public async Task AddStockToPortfolioAsync_ThrowsUnauthorizedAccessException_WhenPortfolioBelongsToAnotherUser()
    {
        await using var dbContext = CreateDbContext();
        var owner = new User { Id = Guid.NewGuid().ToString(), Name = "Owner", Email = "owner@example.com" };
        var intruder = new User { Id = Guid.NewGuid().ToString(), Name = "Intruder", Email = "intruder@example.com" };
        var portfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = owner.Id, Name = "Private", Description = "Restricted" };

        dbContext.Users.AddRange(owner, intruder);
        dbContext.Portfolios.Add(portfolio);
        await dbContext.SaveChangesAsync();

        var service = new HoldingsService(dbContext);
        var request = new AddStockRequest
        {
            Ticker = "MSFT",
            Quantity = 5m,
            AverageBuyPrice = 400m
        };

        Func<Task> act = async () => await service.AddStockToPortfolioAsync(portfolio.Id, intruder.Id, request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        dbContext.Holdings.Should().BeEmpty();
    }

    [Fact]
    public async Task GetPortfolioHoldingsAsync_ReturnsStockAndCryptoForOwnedPortfolioOnly()
    {
        await using var dbContext = CreateDbContext();
        var user = new User { Id = Guid.NewGuid().ToString(), Name = "Portfolio Owner", Email = "owner.holdings@example.com" };
        var otherUser = new User { Id = Guid.NewGuid().ToString(), Name = "Other Owner", Email = "other.holdings@example.com" };
        var portfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = user.Id, Name = "Balanced", Description = "Mixed assets" };
        var otherPortfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = otherUser.Id, Name = "Hidden", Description = "Should stay hidden" };
        var stockHolding = new Holding { Id = Guid.NewGuid().ToString(), PortfolioId = portfolio.Id, Name = "AAPL", Quantity = 12m, AvgPrice = 180m, Type = "Stock", Ticker = "AAPL"};
        var cryptoHolding = new Holding { Id = Guid.NewGuid().ToString(), PortfolioId = portfolio.Id, Name = "BNB", Quantity = 3m, AvgPrice = 500m, Type = "Crypto", Ticker = "BNB" };
        var hiddenHolding = new Holding { Id = Guid.NewGuid().ToString(), PortfolioId = otherPortfolio.Id, Name = "TSLA", Quantity = 4m, AvgPrice = 220m, Type = "Stock", Ticker = "TSLA" };

        dbContext.Users.AddRange(user, otherUser);
        dbContext.Portfolios.AddRange(portfolio, otherPortfolio);
        dbContext.Holdings.AddRange(stockHolding, hiddenHolding, cryptoHolding);
        await dbContext.SaveChangesAsync();

        var service = new HoldingsService(dbContext);

        var responses = await service.GetPortfolioHoldingsAsync(portfolio.Id, user.Id);

        responses.Should().HaveCount(2);
        responses.Select(response => response.AssetName).Should().BeEquivalentTo(["AAPL", "BNB"]);
        responses.Should().NotContain(response => response.AssetName == "TSLA");
        responses.Should().Contain(response => response.Quantity == 12m && response.AverageBuyPrice == 180m);
        responses.Should().Contain(response => response.Quantity == 3m && response.AverageBuyPrice == 500m);
    }

    [Fact]
    public async Task GetPortfolioHoldingsAsync_ThrowsUnauthorizedAccessException_WhenUserDoesNotOwnPortfolio()
    {
        await using var dbContext = CreateDbContext();
        var owner = new User { Id = Guid.NewGuid().ToString(), Name = "Owner Read", Email = "owner.read@example.com" };
        var intruder = new User { Id = Guid.NewGuid().ToString(), Name = "Intruder Read", Email = "intruder.read@example.com" };
        var portfolio = new Portfolio { Id = Guid.NewGuid().ToString(), UserId = owner.Id, Name = "Private Read", Description = "Restricted read" };

        dbContext.Users.AddRange(owner, intruder);
        dbContext.Portfolios.Add(portfolio);
        dbContext.Holdings.Add(new Holding { Id = Guid.NewGuid().ToString(), PortfolioId = portfolio.Id, Name = "NVDA", Quantity = 2m, AvgPrice = 900m, Type = "Stock", Ticker = "NVDA" });
        await dbContext.SaveChangesAsync();

        var service = new HoldingsService(dbContext);

        Func<Task> act = async () => await service.GetPortfolioHoldingsAsync(portfolio.Id, intruder.Id);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    private static ApplicationDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ApplicationDbContext(options);
    }
}
