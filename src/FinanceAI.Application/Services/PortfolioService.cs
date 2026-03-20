using FinanceAI.Application.DTOs.Portfolio;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Services;

public sealed class PortfolioService : IPortfolioService
{
    private readonly IApplicationDbContext _dbContext;

    public PortfolioService(IApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<PortfolioResponse> CreatePortfolioAsync(string userId, CreatePortfolioRequest request)
    {
        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var portfolio = new Portfolio 
        {
            UserId = userId,
            Name = request.Name.Trim(),
            Description = NormalizeDescription(request.Description)
        };

        _dbContext.Portfolios.Add(portfolio);
        await _dbContext.SaveChangesAsync();

        return MapToResponse(portfolio);
    }

    public async Task<IReadOnlyList<PortfolioResponse>> GetUserPortfoliosAsync(string userId)
    {
        return await _dbContext.Portfolios
            .AsNoTracking()
            .Where(portfolio => portfolio.UserId == userId)
            .OrderByDescending(portfolio => portfolio.CreatedAt)
            .Select(portfolio => new PortfolioResponse
            {
                Id = portfolio.Id,
                Name = portfolio.Name,
                Description = portfolio.Description,
                TotalInvested = 0m,
                CreatedAt = portfolio.CreatedAt
            })
            .ToListAsync();
    }

    private static string? NormalizeDescription(string? description)
    {
        return string.IsNullOrWhiteSpace(description) ? null : description.Trim();
    }

    private static PortfolioResponse MapToResponse(Portfolio portfolio)
    {
        return new PortfolioResponse
        {
            Id = portfolio.Id,
            Name = portfolio.Name,
            Description = portfolio.Description,
            TotalInvested = 0m,
            CreatedAt = portfolio.CreatedAt
        };
    }
}
