using System.Net;
using System.Net.Http.Json;
using FinanceAI.Infrastructure.Services;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;

namespace FinanceAI.Infrastructure.Tests;

public class AIServiceTests
{
    [Fact]
    public async Task GetStockPredictionAsync_ReturnsPrediction_FromLegacyPostEndpoint_WhenTddEndpointMissing()
    {
        var handler = new StubHttpMessageHandler(request =>
        {
            if (request.Method == HttpMethod.Get && request.RequestUri?.AbsolutePath == "/predict/AAPL")
            {
                return new HttpResponseMessage(HttpStatusCode.NotFound);
            }

            if (request.Method == HttpMethod.Post && request.RequestUri?.AbsolutePath == "/api/prediction/predict")
            {
                return new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = JsonContent.Create(new
                    {
                        ticker = "AAPL",
                        predictions = new[] { 150.25m, 151.75m },
                        dates = new[] { "2026-03-21", "2026-03-22" },
                        confidence = 0.82m,
                        model_type = "lstm",
                        current_price = 149.50m,
                        technical_indicators = new
                        {
                            rsi = 55.5m,
                            macd = 1.2m,
                            macd_signal = 0.8m,
                            bb_upper = 160m,
                            bb_lower = 140m,
                            sma_20 = 148m,
                            sma_50 = 145m,
                            atr = 2.1m
                        },
                        timestamp = "2026-03-20T00:00:00Z"
                    })
                };
            }

            return new HttpResponseMessage(HttpStatusCode.InternalServerError);
        });

        var client = new HttpClient(handler)
        {
            BaseAddress = new Uri("http://localhost:8000")
        };
        var service = new AIService(new StubHttpClientFactory(client), NullLogger<AIService>.Instance);

        var result = await service.GetStockPredictionAsync("aapl");

        result.Ticker.Should().Be("AAPL");
        result.Direction.Should().Be("up");
        result.PredictedPrice.Should().Be(151.75m);
        result.Confidence.Should().Be(0.82m);
        result.TechnicalIndicators.MacdSignal.Should().Be(0.8m);
    }

    [Fact]
    public async Task GetStockPredictionAsync_ReturnsNeutral_WhenAllEndpointsFail()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.InternalServerError));
        var client = new HttpClient(handler)
        {
            BaseAddress = new Uri("http://localhost:8000")
        };
        var service = new AIService(new StubHttpClientFactory(client), NullLogger<AIService>.Instance);

        var result = await service.GetStockPredictionAsync("msft");

        result.Ticker.Should().Be("MSFT");
        result.Direction.Should().Be("neutral");
        result.ModelType.Should().Be("neutral-fallback");
        result.Confidence.Should().Be(0m);
    }

    private sealed class StubHttpClientFactory : IHttpClientFactory
    {
        private readonly HttpClient _client;

        public StubHttpClientFactory(HttpClient client)
        {
            _client = client;
        }

        public HttpClient CreateClient(string name)
        {
            return _client;
        }
    }

    private sealed class StubHttpMessageHandler : HttpMessageHandler
    {
        private readonly Func<HttpRequestMessage, HttpResponseMessage> _handler;

        public StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> handler)
        {
            _handler = handler;
        }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            return Task.FromResult(_handler(request));
        }
    }
}
