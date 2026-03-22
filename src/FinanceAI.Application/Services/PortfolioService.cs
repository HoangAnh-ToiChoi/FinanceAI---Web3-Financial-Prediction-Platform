using FinanceAI.Application.DTOs.Portfolio;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using System.Text;
using System.Text.Json;

namespace FinanceAI.Application.Services;

public sealed class PortfolioService : IPortfolioService
{
    private readonly IApplicationDbContext _dbContext;
    private readonly MarketDataService _marketDataService;

    public PortfolioService(IApplicationDbContext dbContext, MarketDataService marketDataService)
    {
        _dbContext = dbContext;
        _marketDataService = marketDataService;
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

public sealed class MarketDataService
{
    private static readonly TimeSpan CacheLifetime = TimeSpan.FromMinutes(5);
    private readonly HttpClient _httpClient;
    private readonly IMemoryCache _memoryCache;
    private readonly ILogger<MarketDataService> _logger;

    public MarketDataService(HttpClient httpClient, IMemoryCache memoryCache, ILogger<MarketDataService> logger)
    {
        _httpClient = httpClient;
        _memoryCache = memoryCache;
        _logger = logger;
    }

    public async Task<decimal> GetRealTimePriceAsync(string symbol)
    {
        var normalizedSymbol = NormalizeSymbol(symbol);
        if (string.IsNullOrEmpty(normalizedSymbol))
        {
            return 0m;
        }

        var cacheKey = $"market-price:{normalizedSymbol}";
        if (_memoryCache.TryGetValue(cacheKey, out decimal cachedPrice))
        {
            return cachedPrice;
        }

        try
        {
            var payload = new { ticker = normalizedSymbol };
            var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

            using var response = await _httpClient.PostAsync("/api/prediction/predict", content);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync();
                _logger.LogWarning("[AI Integration] API trả về lỗi {StatusCode} cho mã {Symbol}. Chi tiết: {ErrorBody}", response.StatusCode, symbol, errorBody);
                return 0m;
            }

            var jsonString = await response.Content.ReadAsStringAsync();
            using var document = JsonDocument.Parse(jsonString);

            if (!document.RootElement.TryGetProperty("current_price", out var priceElement) ||
                !priceElement.TryGetDecimal(out var currentPrice))
            {
                _logger.LogWarning("[AI Integration] Không parse được 'current_price' từ JSON response cho mã {Symbol}. Nội dung JSON: {JsonString}", symbol, jsonString);
                return 0m;
            }

            _memoryCache.Set(
                cacheKey,
                currentPrice,
                new MemoryCacheEntryOptions
                {
                    AbsoluteExpirationRelativeToNow = CacheLifetime
                });

            return currentPrice;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"[AI Integration] Lỗi lấy giá thực tế cho mã {symbol}. Chi tiết: {ex.Message}");
            return 0m;
        }
    }

    private static string NormalizeSymbol(string? symbol)
    {
        return string.IsNullOrWhiteSpace(symbol) ? string.Empty : symbol.Trim().ToUpperInvariant();
    }
}
