namespace FinanceAI.Application.Interfaces;

public interface IMarketUpdateBroadcaster
{
    Task BroadcastStockUpdateAsync(string ticker, decimal price, decimal change, DateTime timestamp, CancellationToken cancellationToken = default);
}
