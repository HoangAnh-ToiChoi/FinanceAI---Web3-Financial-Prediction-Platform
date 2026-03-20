using FinanceAI.Application.DTOs.Holdings;

namespace FinanceAI.Application.Interfaces;

public interface IHoldingsService
{
    Task<HoldingResponse> AddStockAsync(string portfolioId, string userId, AddStockRequest request);
    Task<HoldingResponse> AddCryptoAsync(string portfolioId, string userId, AddCryptoRequest request);
    Task<HoldingResponse> AddStockToPortfolioAsync(string portfolioId, string userId, AddStockRequest request);
    Task<HoldingResponse> AddCryptoToPortfolioAsync(string portfolioId, string userId, AddCryptoRequest request);
    Task<IReadOnlyList<HoldingResponse>> GetPortfolioHoldingsAsync(string portfolioId, string userId);
    Task<bool> RemoveHoldingAsync(string portfolioId, string userId, string ticker);
}
