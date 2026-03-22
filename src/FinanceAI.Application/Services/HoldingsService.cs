using FinanceAI.Application.DTOs.Holdings;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Services;

public sealed class HoldingsService : IHoldingsService
{
    private readonly IApplicationDbContext _dbContext;
    private readonly MarketDataService _marketDataService;

    public HoldingsService(IApplicationDbContext dbContext, MarketDataService marketDataService)
    {
        _dbContext = dbContext;
        _marketDataService = marketDataService;
    }

    public Task<HoldingResponse> AddStockToPortfolioAsync(string portfolioId, string userId, AddStockRequest request)
    {
        return AddStockAsync(portfolioId, userId, request);
    }

    public async Task<HoldingResponse> AddStockAsync(string portfolioId, string userId, AddStockRequest request)
    {
        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var portfolio = await GetOwnedPortfolioAsync(portfolioId, userId);
        var holding = new Holding
        {
            PortfolioId = portfolio.Id,
            Ticker = NormalizeRequired(request.Ticker),
            Name = NormalizeRequired(request.Ticker),
            Quantity = request.Quantity,
            AvgPrice = request.AverageBuyPrice,
            Type = "stock"
        };

        portfolio.Holdings.Add(holding);
        await _dbContext.SaveChangesAsync();

        return await MapHoldingAsync(holding);
    }

    public Task<HoldingResponse> AddCryptoToPortfolioAsync(string portfolioId, string userId, AddCryptoRequest request)
    {
        return AddCryptoAsync(portfolioId, userId, request);
    }

    public async Task<HoldingResponse> AddCryptoAsync(string portfolioId, string userId, AddCryptoRequest request)
    {
        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var portfolio = await GetOwnedPortfolioAsync(portfolioId, userId);
        var holding = new Holding
        {
            PortfolioId = portfolio.Id,
            Ticker = NormalizeRequired(request.Symbol),
            Name = NormalizeRequired(request.Symbol),
            Quantity = request.Quantity,
            AvgPrice = request.AverageBuyPrice,
            Type = "crypto"
        };

        portfolio.Holdings.Add(holding);
        await _dbContext.SaveChangesAsync();

        return await MapHoldingAsync(holding);
    }

    public async Task<IReadOnlyList<HoldingResponse>> GetPortfolioHoldingsAsync(string portfolioId, string userId)
    {
        var portfolio = await _dbContext.Portfolios
            .Include(p => p.Holdings)
            .AsNoTracking()
            .SingleOrDefaultAsync(p => p.Id == portfolioId);

        if (portfolio is null)
        {
            throw new KeyNotFoundException("Portfolio was not found.");
        }

        if (portfolio.UserId != userId)
        {
            throw new UnauthorizedAccessException("You do not have access to this portfolio.");
        }

        var holdings = portfolio.Holdings
            .OrderBy(holding => holding.Ticker)
            .ToList();

        var responses = new List<HoldingResponse>(holdings.Count);
        foreach (var holding in holdings)
        {
            responses.Add(await MapHoldingAsync(holding));
        }

        return responses;
    }

    public async Task<bool> RemoveHoldingAsync(string portfolioId, string userId, string ticker)
    {
        var portfolio = await GetOwnedPortfolioAsync(portfolioId, userId);
        var normalizedTicker = NormalizeRequired(ticker);

        if (string.IsNullOrWhiteSpace(normalizedTicker))
        {
            throw new ArgumentException("Ticker is required.", nameof(ticker));
        }

        var holdingsToRemove = await _dbContext.Holdings
            .Where(holding => holding.PortfolioId == portfolio.Id && holding.Ticker == normalizedTicker)
            .ToListAsync();

        if (holdingsToRemove.Count == 0)
        {
            return false;
        }

        _dbContext.Holdings.RemoveRange(holdingsToRemove);
        await _dbContext.SaveChangesAsync();

        return true;
    }

    private async Task<Portfolio> GetOwnedPortfolioAsync(string portfolioId, string userId)
    {
        var portfolio = await _dbContext.Portfolios
            .SingleOrDefaultAsync(existingPortfolio => existingPortfolio.Id == portfolioId);

        if (portfolio is null)
        {
            throw new KeyNotFoundException("Portfolio was not found.");
        }

        if (portfolio.UserId != userId)
        {
            throw new UnauthorizedAccessException("You do not have access to this portfolio.");
        }

        return portfolio;
    }

    private async Task<HoldingResponse> MapHoldingAsync(Holding holding)
    {
        var currentPrice = await _marketDataService.GetRealTimePriceAsync(holding.Ticker);
        var totalValue = currentPrice * holding.Quantity;
        var pnlValue = (currentPrice - holding.AvgPrice) * holding.Quantity;
        var pnlPercent = holding.AvgPrice == 0m
            ? 0m
            : decimal.Round(((currentPrice - holding.AvgPrice) / holding.AvgPrice) * 100m, 2);

        return new HoldingResponse
        {
            Id = holding.Id,
            AssetName = holding.Ticker,
            Quantity = holding.Quantity,
            AverageBuyPrice = holding.AvgPrice,
            CurrentPrice = currentPrice,
            TotalValue = totalValue,
            PnlValue = pnlValue,
            PnlPercent = pnlPercent
        };
    }

    private static string NormalizeRequired(string? value)
    {
        return value?.Trim().ToUpperInvariant() ?? string.Empty;
    }
}
