using FinanceAI.API.Controllers.v1;
using FinanceAI.Application.DTOs.Market;
using FinanceAI.Application.Interfaces;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace FinanceAI.API.Tests;

public class StocksControllerTests
{
    [Fact]
    public async Task GetPrediction_ReturnsOk_WhenAiServiceReturnsPrediction()
    {
        var stockMarketService = new Mock<IStockMarketService>();
        var aiService = new Mock<IAIService>();
        var controller = new StocksController(stockMarketService.Object, aiService.Object);
        var response = new PredictionResponse
        {
            Ticker = "AAPL",
            Predictions = new[] { 150m, 151m },
            Dates = new[] { "2026-03-21", "2026-03-22" },
            Confidence = 0.80m,
            ModelType = "lstm",
            CurrentPrice = 149m,
            Direction = "up",
            PredictedPrice = 151m,
            Timestamp = "2026-03-20T00:00:00Z"
        };

        aiService
            .Setup(service => service.GetStockPredictionAsync("AAPL"))
            .ReturnsAsync(response);

        var result = await controller.GetPrediction("AAPL");

        var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
        okResult.StatusCode.Should().Be(StatusCodes.Status200OK);
        okResult.Value.Should().BeSameAs(response);
        aiService.Verify(service => service.GetStockPredictionAsync("AAPL"), Times.Once);
    }
}
