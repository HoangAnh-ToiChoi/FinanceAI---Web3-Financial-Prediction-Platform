using FinanceAI.Application.Interfaces;
using Microsoft.Extensions.Hosting;

namespace FinanceAI.Infrastructure.Workers;

public sealed class MarketDataSimulatorWorker : BackgroundService
{
    private readonly IMarketUpdateBroadcaster _marketUpdateBroadcaster;
    private readonly Random _random = new();

    public MarketDataSimulatorWorker(IMarketUpdateBroadcaster marketUpdateBroadcaster)
    {
        _marketUpdateBroadcaster = marketUpdateBroadcaster;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var currentPrices = new Dictionary<string, decimal>(StringComparer.OrdinalIgnoreCase)
        {
            ["FPT"] = 134500m,
            ["VCB"] = 92300m
        };

        while (!stoppingToken.IsCancellationRequested)
        {
            foreach (var ticker in currentPrices.Keys.ToList())
            {
                var currentPrice = currentPrices[ticker];
                var change = decimal.Round(((decimal)_random.NextDouble() * 2m) - 1m, 2);
                var nextPrice = decimal.Round(currentPrice * (1m + (change / 100m)), 2);

                currentPrices[ticker] = nextPrice;

                await _marketUpdateBroadcaster.BroadcastStockUpdateAsync(
                    ticker,
                    nextPrice,
                    change,
                    DateTime.UtcNow,
                    stoppingToken);
            }

            await Task.Delay(TimeSpan.FromSeconds(3), stoppingToken);
        }
    }
}
