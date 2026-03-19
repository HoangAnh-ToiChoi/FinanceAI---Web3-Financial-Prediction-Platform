using FinanceAI.Application.DTOs.Market;
using FinanceAI.Application.Interfaces;

namespace FinanceAI.Infrastructure.Services;

public sealed class MockStockMarketService : IStockMarketService
{
    private static readonly IReadOnlyDictionary<string, StockProfileDto> StockProfiles =
        new Dictionary<string, StockProfileDto>(StringComparer.OrdinalIgnoreCase)
        {
            ["FPT"] = new StockProfileDto
            {
                Ticker = "FPT",
                CompanyName = "FPT Corporation",
                Sector = "Technology",
                CurrentPrice = 134500m,
                ChangePercentage = 1.85m
            },
            ["VCB"] = new StockProfileDto
            {
                Ticker = "VCB",
                CompanyName = "Joint Stock Commercial Bank for Foreign Trade of Vietnam",
                Sector = "Banking",
                CurrentPrice = 92300m,
                ChangePercentage = 0.92m
            },
            ["HPG"] = new StockProfileDto
            {
                Ticker = "HPG",
                CompanyName = "Hoa Phat Group Joint Stock Company",
                Sector = "Steel",
                CurrentPrice = 28150m,
                ChangePercentage = -0.74m
            }
        };

    public Task<StockProfileDto> GetStockProfileAsync(string ticker)
    {
        var normalizedTicker = NormalizeTicker(ticker);

        if (!StockProfiles.TryGetValue(normalizedTicker, out var profile))
        {
            throw new KeyNotFoundException($"Stock '{normalizedTicker}' was not found.");
        }

        return Task.FromResult(profile);
    }

    public async Task<IReadOnlyList<HistoricalDataDto>> GetHistoricalDataAsync(string ticker, string period)
    {
        var profile = await GetStockProfileAsync(ticker);
        var tradingDays = ResolveTradingDays(period);

        return GenerateHistoricalData(profile, tradingDays);
    }

    public Task<IReadOnlyList<StockProfileDto>> GetTrendingStocksAsync()
    {
        IReadOnlyList<StockProfileDto> trendingStocks = StockProfiles.Values
            .OrderByDescending(stock => Math.Abs(stock.ChangePercentage))
            .ThenBy(stock => stock.Ticker)
            .ToList();

        return Task.FromResult(trendingStocks);
    }

    private static IReadOnlyList<HistoricalDataDto> GenerateHistoricalData(StockProfileDto profile, int tradingDays)
    {
        var history = new List<HistoricalDataDto>(tradingDays);
        var seed = profile.Ticker.Sum(static character => character);
        var baseClose = profile.CurrentPrice * (1m - (profile.ChangePercentage / 100m));
        var currentDate = DateTime.UtcNow.Date;

        for (var dayIndex = tradingDays - 1; dayIndex >= 0; dayIndex--)
        {
            var date = currentDate.AddDays(-dayIndex);
            var trendFactor = 1m + (((seed + dayIndex) % 9) - 4) / 1000m;
            var momentumFactor = 1m + (profile.ChangePercentage / 100m) * ((tradingDays - dayIndex) / (decimal)tradingDays);
            var close = decimal.Round(baseClose * trendFactor * momentumFactor, 2);
            var open = decimal.Round(close * (1m - (((seed + dayIndex * 2) % 5) + 1) / 1000m), 2);
            var high = decimal.Round(Math.Max(open, close) * (1m + (((seed + dayIndex * 3) % 4) + 1) / 1000m), 2);
            var low = decimal.Round(Math.Min(open, close) * (1m - (((seed + dayIndex * 5) % 4) + 1) / 1000m), 2);
            var volume = 900000L + ((seed * 43L) + (dayIndex * 17500L));

            history.Add(new HistoricalDataDto
            {
                Date = date,
                Open = open,
                High = high,
                Low = low,
                Close = close,
                Volume = volume
            });
        }

        return history;
    }

    private static string NormalizeTicker(string ticker)
    {
        if (string.IsNullOrWhiteSpace(ticker))
        {
            throw new ArgumentException("Ticker is required.", nameof(ticker));
        }

        return ticker.Trim().ToUpperInvariant();
    }

    private static int ResolveTradingDays(string? period)
    {
        var normalizedPeriod = string.IsNullOrWhiteSpace(period)
            ? "1M"
            : period.Trim().ToUpperInvariant();

        return normalizedPeriod switch
        {
            "1W" => 5,
            "1M" => 22,
            "3M" => 66,
            "6M" => 132,
            "1Y" => 264,
            _ => throw new ArgumentException("Period must be one of: 1W, 1M, 3M, 6M, 1Y.", nameof(period))
        };
    }
}
