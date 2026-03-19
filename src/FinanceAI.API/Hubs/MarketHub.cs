using Microsoft.AspNetCore.SignalR;

namespace FinanceAI.API.Hubs;

public sealed class MarketHub : Hub
{
    public async Task SubscribeStock(string[] tickers)
    {
        foreach (var ticker in tickers)
        {
            if (string.IsNullOrWhiteSpace(ticker))
            {
                continue;
            }

            await Groups.AddToGroupAsync(Context.ConnectionId, ticker.Trim().ToUpperInvariant());
        }
    }

    public async Task SubscribeCrypto(string[] addresses, int chainId)
    {
        foreach (var address in addresses)
        {
            if (string.IsNullOrWhiteSpace(address))
            {
                continue;
            }

            var groupName = $"{chainId}_{address.Trim().ToLowerInvariant()}";
            await Groups.AddToGroupAsync(Context.ConnectionId, groupName);
        }
    }
}
