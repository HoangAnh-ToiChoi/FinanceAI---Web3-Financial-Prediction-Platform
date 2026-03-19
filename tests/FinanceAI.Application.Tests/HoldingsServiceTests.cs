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
        var user = new ApplicationUser("Investor", "investor.stock@example.com", 29);
        var portfolio = new Portfolio(user.Id, "Growth", "US equities");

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

        var savedHolding = await dbContext.PortfolioHoldings.SingleAsync();
        var updatedPortfolio = await dbContext.Portfolios.SingleAsync();

        response.Id.Should().Be(savedHolding.Id);
        response.AssetName.Should().Be("AAPL");
        response.Quantity.Should().Be(10m);
        response.AverageBuyPrice.Should().Be(150m);

        savedHolding.PortfolioId.Should().Be(portfolio.Id);
        savedHolding.Ticker.Should().Be("AAPL");
        updatedPortfolio.TotalInvested.Should().Be(1500m);
    }

    [Fact]
    public async Task AddCryptoToPortfolioAsync_AddsHoldingAndUpdatesPortfolioInvestment_WhenUserOwnsPortfolio()
    {
        await using var dbContext = CreateDbContext();
        var user = new ApplicationUser("Crypto Investor", "investor.crypto@example.com", 31);
        var portfolio = new Portfolio(user.Id, "On-chain", "Crypto positions");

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

        var savedHolding = await dbContext.CryptoHoldings.SingleAsync();
        var updatedPortfolio = await dbContext.Portfolios.SingleAsync();

        response.Id.Should().Be(savedHolding.Id);
        response.AssetName.Should().Be("ETH");
        response.Quantity.Should().Be(2m);
        response.AverageBuyPrice.Should().Be(3500m);

        savedHolding.PortfolioId.Should().Be(portfolio.Id);
        savedHolding.ContractAddress.Should().Be("0xabc123");
        savedHolding.Symbol.Should().Be("ETH");
        updatedPortfolio.TotalInvested.Should().Be(7000m);
    }

    [Fact]
    public async Task AddStockToPortfolioAsync_ThrowsUnauthorizedAccessException_WhenPortfolioBelongsToAnotherUser()
    {
        await using var dbContext = CreateDbContext();
        var owner = new ApplicationUser("Owner", "owner@example.com", 30);
        var intruder = new ApplicationUser("Intruder", "intruder@example.com", 30);
        var portfolio = new Portfolio(owner.Id, "Private", "Restricted");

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
        dbContext.PortfolioHoldings.Should().BeEmpty();
        dbContext.Portfolios.Single().TotalInvested.Should().Be(0m);
    }

    [Fact]
    public async Task GetPortfolioHoldingsAsync_ReturnsStockAndCryptoForOwnedPortfolioOnly()
    {
        await using var dbContext = CreateDbContext();
        var user = new ApplicationUser("Portfolio Owner", "owner.holdings@example.com", 35);
        var otherUser = new ApplicationUser("Other Owner", "other.holdings@example.com", 36);
        var portfolio = new Portfolio(user.Id, "Balanced", "Mixed assets");
        var otherPortfolio = new Portfolio(otherUser.Id, "Hidden", "Should stay hidden");
        var stockHolding = new PortfolioHolding(portfolio.Id, "AAPL", 12m, 180m);
        var cryptoHolding = new CryptoHolding(portfolio.Id, "0xdef456", 56, "bnb", 3m, 500m);
        var hiddenHolding = new PortfolioHolding(otherPortfolio.Id, "TSLA", 4m, 220m);

        dbContext.Users.AddRange(user, otherUser);
        dbContext.Portfolios.AddRange(portfolio, otherPortfolio);
        dbContext.PortfolioHoldings.AddRange(stockHolding, hiddenHolding);
        dbContext.CryptoHoldings.Add(cryptoHolding);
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
        var owner = new ApplicationUser("Owner Read", "owner.read@example.com", 30);
        var intruder = new ApplicationUser("Intruder Read", "intruder.read@example.com", 30);
        var portfolio = new Portfolio(owner.Id, "Private Read", "Restricted read");

        dbContext.Users.AddRange(owner, intruder);
        dbContext.Portfolios.Add(portfolio);
        dbContext.PortfolioHoldings.Add(new PortfolioHolding(portfolio.Id, "NVDA", 2m, 900m));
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
