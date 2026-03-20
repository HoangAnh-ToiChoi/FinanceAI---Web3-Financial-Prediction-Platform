using FinanceAI.Application.DTOs.Market;

namespace FinanceAI.Application.Interfaces;

public interface IAIService
{
    Task<PredictionResponse> GetStockPredictionAsync(string ticker);
}
