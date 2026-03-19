using FinanceAI.Application.DTOs.Holdings;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Services;

public sealed class HoldingsService : IHoldingsService
{
    private readonly IApplicationDbContext _dbContext;

    public HoldingsService(IApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task<HoldingResponse> AddStockToPortfolioAsync(Guid portfolioId, Guid userId, AddStockRequest request)
    {
        return AddStockAsync(portfolioId, userId, request);
    }

    public async Task<HoldingResponse> AddStockAsync(Guid portfolioId, Guid userId, AddStockRequest request)
    {
        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var portfolio = await GetOwnedPortfolioAsync(portfolioId, userId);
        var holding = new PortfolioHolding(
            portfolio.Id,
            NormalizeRequired(request.Ticker),
            request.Quantity,
            request.AverageBuyPrice);

        _dbContext.PortfolioHoldings.Add(holding);
        portfolio.AddInvestment(request.Quantity * request.AverageBuyPrice);
        await _dbContext.SaveChangesAsync();

        return MapStockHolding(holding);
    }

    public Task<HoldingResponse> AddCryptoToPortfolioAsync(Guid portfolioId, Guid userId, AddCryptoRequest request)
    {
        return AddCryptoAsync(portfolioId, userId, request);
    }

    public async Task<HoldingResponse> AddCryptoAsync(Guid portfolioId, Guid userId, AddCryptoRequest request)
    {
        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var portfolio = await GetOwnedPortfolioAsync(portfolioId, userId);
        var holding = new CryptoHolding(
            portfolio.Id,
            NormalizeRequired(request.ContractAddress),
            request.ChainId,
            NormalizeRequired(request.Symbol),
            request.Quantity,
            request.AverageBuyPrice);

        _dbContext.CryptoHoldings.Add(holding);
        portfolio.AddInvestment(request.Quantity * request.AverageBuyPrice);
        await _dbContext.SaveChangesAsync();

        return MapCryptoHolding(holding);
    }

    public async Task<IReadOnlyList<HoldingResponse>> GetPortfolioHoldingsAsync(Guid portfolioId, Guid userId)
    {
        await EnsureUserOwnsPortfolioAsync(portfolioId, userId);

        var stockHoldings = await _dbContext.PortfolioHoldings
            .AsNoTracking()
            .Where(holding => holding.PortfolioId == portfolioId)
            .Select(holding => new HoldingResponse
            {
                Id = holding.Id,
                AssetName = holding.Ticker,
                Quantity = holding.Quantity,
                AverageBuyPrice = holding.AverageBuyPrice
            })
            .ToListAsync();

        var cryptoHoldings = await _dbContext.CryptoHoldings
            .AsNoTracking()
            .Where(holding => holding.PortfolioId == portfolioId)
            .Select(holding => new HoldingResponse
            {
                Id = holding.Id,
                AssetName = holding.Symbol,
                Quantity = holding.Quantity,
                AverageBuyPrice = holding.AverageBuyPrice
            })
            .ToListAsync();

        return stockHoldings
            .Concat(cryptoHoldings)
            .OrderBy(holding => holding.AssetName)
            .ToList();
    }

    private async Task<Portfolio> GetOwnedPortfolioAsync(Guid portfolioId, Guid userId)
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

    private async Task EnsureUserOwnsPortfolioAsync(Guid portfolioId, Guid userId)
    {
        _ = await GetOwnedPortfolioAsync(portfolioId, userId);
    }

    private static string NormalizeRequired(string? value)
    {
        return value?.Trim() ?? string.Empty;
    }

    private static HoldingResponse MapStockHolding(PortfolioHolding holding)
    {
        return new HoldingResponse
        {
            Id = holding.Id,
            AssetName = holding.Ticker,
            Quantity = holding.Quantity,
            AverageBuyPrice = holding.AverageBuyPrice
        };
    }

    private static HoldingResponse MapCryptoHolding(CryptoHolding holding)
    {
        return new HoldingResponse
        {
            Id = holding.Id,
            AssetName = holding.Symbol,
            Quantity = holding.Quantity,
            AverageBuyPrice = holding.AverageBuyPrice
        };
    }
}
