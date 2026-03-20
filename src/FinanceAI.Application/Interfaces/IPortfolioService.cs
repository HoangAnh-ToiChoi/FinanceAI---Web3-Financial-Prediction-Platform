using FinanceAI.Application.DTOs.Portfolio;

namespace FinanceAI.Application.Interfaces;

public interface IPortfolioService
{
    Task<PortfolioResponse> CreatePortfolioAsync(string userId, CreatePortfolioRequest request);
    Task<IReadOnlyList<PortfolioResponse>> GetUserPortfoliosAsync(string userId);
}
