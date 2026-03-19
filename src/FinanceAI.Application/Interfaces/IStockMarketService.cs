using FinanceAI.Application.DTOs.Market;

namespace FinanceAI.Application.Interfaces;

public interface IStockMarketService
{
    Task<StockProfileDto> GetStockProfileAsync(string ticker);

    Task<IReadOnlyList<HistoricalDataDto>> GetHistoricalDataAsync(string ticker, string period);

    Task<IReadOnlyList<StockProfileDto>> GetTrendingStocksAsync();
}
