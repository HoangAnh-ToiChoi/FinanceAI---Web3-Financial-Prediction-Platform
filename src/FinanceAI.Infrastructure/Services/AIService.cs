using System.Net.Http.Json;
using System.Text.Json.Serialization;
using FinanceAI.Application.DTOs.Market;
using FinanceAI.Application.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Http;
using System.Net.Http;

namespace FinanceAI.Infrastructure.Services;

public sealed class AIService : IAIService
{
    private const string ClientName = "AIService";
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<AIService> _logger;

    public AIService(IHttpClientFactory httpClientFactory, ILogger<AIService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public async Task<PredictionResponse> GetStockPredictionAsync(string ticker)
    {
        var normalizedTicker = NormalizeTicker(ticker);

        try
        {
            var client = _httpClientFactory.CreateClient(ClientName);

            var prediction =
                await TryGetPredictionFromTddEndpointAsync(client, normalizedTicker) ??
                await TryGetPredictionFromCurrentFastApiEndpointAsync(client, normalizedTicker);

            return prediction ?? CreateNeutralPrediction(normalizedTicker);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch AI prediction for ticker {Ticker}. Returning neutral fallback.", normalizedTicker);
            return CreateNeutralPrediction(normalizedTicker);
        }
    }

    private async Task<PredictionResponse?> TryGetPredictionFromTddEndpointAsync(HttpClient client, string ticker)
    {
        using var response = await client.GetAsync($"/predict/{Uri.EscapeDataString(ticker)}");

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogInformation("AI service GET /predict/{{ticker}} returned status code {StatusCode} for {Ticker}.", response.StatusCode, ticker);
            return null;
        }

        return await DeserializePredictionAsync(response, ticker);
    }

    private async Task<PredictionResponse?> TryGetPredictionFromCurrentFastApiEndpointAsync(HttpClient client, string ticker)
    {
        using var response = await client.PostAsJsonAsync("/api/prediction/predict", new
        {
            ticker,
            days = 30,
            model_type = "lstm"
        });

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogInformation("AI service POST /api/prediction/predict returned status code {StatusCode} for {Ticker}.", response.StatusCode, ticker);
            return null;
        }

        return await DeserializePredictionAsync(response, ticker);
    }

    private static async Task<PredictionResponse?> DeserializePredictionAsync(HttpResponseMessage response, string ticker)
    {
        var apiResponse = await response.Content.ReadFromJsonAsync<AiPredictionApiResponse>();
        if (apiResponse is null)
        {
            return null;
        }

        var hasUsablePayload =
            !string.IsNullOrWhiteSpace(apiResponse.Ticker) ||
            (apiResponse.Predictions is { Count: > 0 }) ||
            apiResponse.CurrentPrice > 0m;

        return hasUsablePayload ? MapToPredictionResponse(apiResponse, ticker) : null;
    }

    private static PredictionResponse MapToPredictionResponse(AiPredictionApiResponse response, string ticker)
    {
        var predictions = response.Predictions?.ToArray() ?? Array.Empty<decimal>();
        var dates = response.Dates?.ToArray() ?? Array.Empty<string>();
        var currentPrice = response.CurrentPrice;
        var predictedPrice = predictions.Length > 0 ? predictions[^1] : currentPrice;
        var direction = predictedPrice > currentPrice
            ? "up"
            : predictedPrice < currentPrice
                ? "down"
                : "neutral";

        return new PredictionResponse
        {
            Ticker = string.IsNullOrWhiteSpace(response.Ticker) ? ticker : response.Ticker.Trim().ToUpperInvariant(),
            Predictions = predictions,
            Dates = dates,
            Confidence = ClampConfidence(response.Confidence),
            ModelType = string.IsNullOrWhiteSpace(response.ModelType) ? "unknown" : response.ModelType,
            CurrentPrice = currentPrice,
            TechnicalIndicators = new PredictionTechnicalIndicatorsResponse
            {
                Rsi = response.TechnicalIndicators?.Rsi ?? 0m,
                Macd = response.TechnicalIndicators?.Macd ?? 0m,
                MacdSignal = response.TechnicalIndicators?.MacdSignal ?? 0m,
                BbUpper = response.TechnicalIndicators?.BbUpper ?? 0m,
                BbLower = response.TechnicalIndicators?.BbLower ?? 0m,
                Sma20 = response.TechnicalIndicators?.Sma20 ?? 0m,
                Sma50 = response.TechnicalIndicators?.Sma50 ?? 0m,
                Atr = response.TechnicalIndicators?.Atr ?? 0m
            },
            Timestamp = string.IsNullOrWhiteSpace(response.Timestamp) ? DateTime.UtcNow.ToString("O") : response.Timestamp,
            Direction = direction,
            PredictedPrice = predictedPrice
        };
    }

    private static PredictionResponse CreateNeutralPrediction(string ticker)
    {
        return new PredictionResponse
        {
            Ticker = ticker,
            Predictions = Array.Empty<decimal>(),
            Dates = Array.Empty<string>(),
            Confidence = 0m,
            ModelType = "neutral-fallback",
            CurrentPrice = 0m,
            TechnicalIndicators = new PredictionTechnicalIndicatorsResponse
            {
                Rsi = 50m
            },
            Timestamp = DateTime.UtcNow.ToString("O"),
            Direction = "neutral",
            PredictedPrice = 0m
        };
    }

    private static decimal ClampConfidence(decimal value)
    {
        if (value < 0m)
        {
            return 0m;
        }

        return value > 1m ? 1m : value;
    }

    private static string NormalizeTicker(string ticker)
    {
        return string.IsNullOrWhiteSpace(ticker) ? "UNKNOWN" : ticker.Trim().ToUpperInvariant();
    }

    private sealed class AiPredictionApiResponse
    {
        [JsonPropertyName("ticker")]
        public string Ticker { get; init; } = string.Empty;

        [JsonPropertyName("predictions")]
        public IReadOnlyList<decimal>? Predictions { get; init; }

        [JsonPropertyName("dates")]
        public IReadOnlyList<string>? Dates { get; init; }

        [JsonPropertyName("confidence")]
        public decimal Confidence { get; init; }

        [JsonPropertyName("model_type")]
        public string ModelType { get; init; } = string.Empty;

        [JsonPropertyName("current_price")]
        public decimal CurrentPrice { get; init; }

        [JsonPropertyName("technical_indicators")]
        public AiPredictionTechnicalIndicatorsApiResponse? TechnicalIndicators { get; init; }

        [JsonPropertyName("timestamp")]
        public string Timestamp { get; init; } = string.Empty;
    }

    private sealed class AiPredictionTechnicalIndicatorsApiResponse
    {
        [JsonPropertyName("rsi")]
        public decimal Rsi { get; init; }

        [JsonPropertyName("macd")]
        public decimal Macd { get; init; }

        [JsonPropertyName("macd_signal")]
        public decimal MacdSignal { get; init; }

        [JsonPropertyName("bb_upper")]
        public decimal BbUpper { get; init; }

        [JsonPropertyName("bb_lower")]
        public decimal BbLower { get; init; }

        [JsonPropertyName("sma_20")]
        public decimal Sma20 { get; init; }

        [JsonPropertyName("sma_50")]
        public decimal Sma50 { get; init; }

        [JsonPropertyName("atr")]
        public decimal Atr { get; init; }
    }
}

