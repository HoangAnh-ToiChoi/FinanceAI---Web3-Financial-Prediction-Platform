using FinanceAI.Application.DTOs.Holdings;

namespace FinanceAI.Application.Interfaces;

public interface IHoldingsService
{
    Task<HoldingResponse> AddStockAsync(Guid portfolioId, Guid userId, AddStockRequest request);
    Task<HoldingResponse> AddCryptoAsync(Guid portfolioId, Guid userId, AddCryptoRequest request);
    Task<HoldingResponse> AddStockToPortfolioAsync(Guid portfolioId, Guid userId, AddStockRequest request);
    Task<HoldingResponse> AddCryptoToPortfolioAsync(Guid portfolioId, Guid userId, AddCryptoRequest request);
    Task<IReadOnlyList<HoldingResponse>> GetPortfolioHoldingsAsync(Guid portfolioId, Guid userId);
}
