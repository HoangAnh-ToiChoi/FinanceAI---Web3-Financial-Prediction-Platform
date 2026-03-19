using FinanceAI.Application.DTOs.Portfolio;

namespace FinanceAI.Application.Interfaces;

public interface IPortfolioService
{
    Task<PortfolioResponse> CreatePortfolioAsync(Guid userId, CreatePortfolioRequest request);
    Task<IReadOnlyList<PortfolioResponse>> GetUserPortfoliosAsync(Guid userId);
}
