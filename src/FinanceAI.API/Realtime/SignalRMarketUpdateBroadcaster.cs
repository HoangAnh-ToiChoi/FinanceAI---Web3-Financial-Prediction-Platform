using FinanceAI.API.Hubs;
using FinanceAI.Application.Interfaces;
using Microsoft.AspNetCore.SignalR;

namespace FinanceAI.API.Realtime;

public sealed class SignalRMarketUpdateBroadcaster : IMarketUpdateBroadcaster
{
    private readonly IHubContext<MarketHub> _hubContext;

    public SignalRMarketUpdateBroadcaster(IHubContext<MarketHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public Task BroadcastStockUpdateAsync(
        string ticker,
        decimal price,
        decimal change,
        DateTime timestamp,
        CancellationToken cancellationToken = default)
    {
        return _hubContext.Clients.Group(ticker).SendAsync("StockUpdate", new
        {
            ticker,
            price,
            change,
            ts = timestamp
        }, cancellationToken);
    }
}
