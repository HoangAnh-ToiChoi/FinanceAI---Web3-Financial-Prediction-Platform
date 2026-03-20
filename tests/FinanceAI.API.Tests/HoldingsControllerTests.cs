using System.Security.Claims;
using FinanceAI.API.Controllers.v1;
using FinanceAI.Application.DTOs.Holdings;
using FinanceAI.Application.Interfaces;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace FinanceAI.API.Tests;

public class HoldingsControllerTests
{
    private readonly Mock<IHoldingsService> _holdingsService;
    private readonly HoldingsController _controller;

    public HoldingsControllerTests()
    {
        _holdingsService = new Mock<IHoldingsService>();
        _controller = new HoldingsController(_holdingsService.Object);
    }

    [Fact]
    public async Task AddHolding_ReturnsCreated_WhenTypeIsStock()
    {
        var userId = Guid.NewGuid().ToString();
        var portfolioId = Guid.NewGuid().ToString();
        SetAuthenticatedUser(userId);

        var request = new AddHoldingRequest
        {
            Ticker = "AAPL",
            Quantity = 10m,
            AvgPrice = 150m,
            Type = "stock"
        };

        var response = new HoldingResponse
        {
            Id = Guid.NewGuid().ToString(),
            AssetName = "AAPL",
            Quantity = 10m,
            AverageBuyPrice = 150m,
            CurrentPrice = 157.5m,
            TotalValue = 1575m,
            PnlValue = 75m,
            PnlPercent = 5.0m
        };

        _holdingsService
            .Setup(service => service.AddStockAsync(
                portfolioId,
                userId,
                It.Is<AddStockRequest>(payload =>
                    payload.Ticker == "AAPL" &&
                    payload.Quantity == 10m &&
                    payload.AverageBuyPrice == 150m)))
            .ReturnsAsync(response);

        var result = await _controller.AddHolding(portfolioId, request, CancellationToken.None);

        var objectResult = result.Should().BeOfType<ObjectResult>().Subject;
        objectResult.StatusCode.Should().Be(StatusCodes.Status201Created);
        objectResult.Value.Should().Be(response);
        _holdingsService.Verify(service => service.AddStockAsync(portfolioId, userId, It.IsAny<AddStockRequest>()), Times.Once);
        _holdingsService.Verify(service => service.AddCryptoAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<AddCryptoRequest>()), Times.Never);
    }

    [Fact]
    public async Task AddHolding_ReturnsCreated_WhenTypeIsCrypto()
    {
        var userId = Guid.NewGuid().ToString();
        var portfolioId = Guid.NewGuid().ToString();
        SetAuthenticatedUser(userId);

        var request = new AddHoldingRequest
        {
            Ticker = "BTC",
            Quantity = 0.5m,
            AvgPrice = 65000m,
            Type = "crypto"
        };

        var response = new HoldingResponse
        {
            Id = Guid.NewGuid().ToString(),
            AssetName = "BTC",
            Quantity = 0.5m,
            AverageBuyPrice = 65000m,
            CurrentPrice = 68250m,
            TotalValue = 34125m,
            PnlValue = 1625m,
            PnlPercent = 5.0m
        };

        _holdingsService
            .Setup(service => service.AddCryptoAsync(
                portfolioId,
                userId,
                It.Is<AddCryptoRequest>(payload =>
                    payload.ContractAddress == "BTC" &&
                    payload.ChainId == 1 &&
                    payload.Symbol == "BTC" &&
                    payload.Quantity == 0.5m &&
                    payload.AverageBuyPrice == 65000m)))
            .ReturnsAsync(response);

        var result = await _controller.AddHolding(portfolioId, request, CancellationToken.None);

        var objectResult = result.Should().BeOfType<ObjectResult>().Subject;
        objectResult.StatusCode.Should().Be(StatusCodes.Status201Created);
        objectResult.Value.Should().Be(response);
        _holdingsService.Verify(service => service.AddCryptoAsync(portfolioId, userId, It.IsAny<AddCryptoRequest>()), Times.Once);
        _holdingsService.Verify(service => service.AddStockAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<AddStockRequest>()), Times.Never);
    }

    [Fact]
    public async Task AddHolding_ReturnsBadRequest_WhenTypeIsInvalid()
    {
        var userId = Guid.NewGuid().ToString();
        var portfolioId = Guid.NewGuid().ToString();
        SetAuthenticatedUser(userId);

        var request = new AddHoldingRequest
        {
            Ticker = "GOLD",
            Quantity = 1m,
            AvgPrice = 100m,
            Type = "commodity"
        };

        var result = await _controller.AddHolding(portfolioId, request, CancellationToken.None);

        var badRequest = result.Should().BeOfType<BadRequestObjectResult>().Subject;
        var problemDetails = badRequest.Value.Should().BeOfType<ProblemDetails>().Subject;
        badRequest.StatusCode.Should().Be(StatusCodes.Status400BadRequest);
        problemDetails.Title.Should().Be("Invalid holding type.");
        _holdingsService.Verify(service => service.AddStockAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<AddStockRequest>()), Times.Never);
        _holdingsService.Verify(service => service.AddCryptoAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<AddCryptoRequest>()), Times.Never);
    }

    [Fact]
    public async Task GetAll_ReturnsOk_WhenUserOwnsPortfolio()
    {
        var userId = Guid.NewGuid().ToString();
        var portfolioId = Guid.NewGuid().ToString();
        SetAuthenticatedUser(userId);

        IReadOnlyList<HoldingResponse> response =
        [
            new HoldingResponse
            {
                Id = Guid.NewGuid().ToString(),
                AssetName = "AAPL",
                Quantity = 10m,
                AverageBuyPrice = 150m,
                CurrentPrice = 157.5m,
                TotalValue = 1575m,
                PnlValue = 75m,
                PnlPercent = 5.0m
            }
        ];

        _holdingsService
            .Setup(service => service.GetPortfolioHoldingsAsync(portfolioId, userId))
            .ReturnsAsync(response);

        var result = await _controller.GetAll(portfolioId, CancellationToken.None);

        var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
        okResult.StatusCode.Should().Be(StatusCodes.Status200OK);
        okResult.Value.Should().BeSameAs(response);
        _holdingsService.Verify(service => service.GetPortfolioHoldingsAsync(portfolioId, userId), Times.Once);
    }

    [Fact]
    public async Task DeleteHolding_ReturnsNoContent_WhenRemovalSucceeds()
    {
        var userId = Guid.NewGuid().ToString();
        var portfolioId = Guid.NewGuid().ToString();
        SetAuthenticatedUser(userId);

        _holdingsService
            .Setup(service => service.RemoveHoldingAsync(portfolioId, userId, "AAPL"))
            .ReturnsAsync(true);

        var result = await _controller.DeleteHolding(portfolioId, "AAPL", CancellationToken.None);

        var noContentResult = result.Should().BeOfType<NoContentResult>().Subject;
        noContentResult.StatusCode.Should().Be(StatusCodes.Status204NoContent);
        _holdingsService.Verify(service => service.RemoveHoldingAsync(portfolioId, userId, "AAPL"), Times.Once);
    }

    [Fact]
    public async Task DeleteHolding_ReturnsNotFound_WhenTickerDoesNotExist()
    {
        var userId = Guid.NewGuid().ToString();
        var portfolioId = Guid.NewGuid().ToString();
        SetAuthenticatedUser(userId);

        _holdingsService
            .Setup(service => service.RemoveHoldingAsync(portfolioId, userId, "AAPL"))
            .ReturnsAsync(false);

        var result = await _controller.DeleteHolding(portfolioId, "AAPL", CancellationToken.None);

        var notFoundResult = result.Should().BeOfType<NotFoundObjectResult>().Subject;
        notFoundResult.StatusCode.Should().Be(StatusCodes.Status404NotFound);
        _holdingsService.Verify(service => service.RemoveHoldingAsync(portfolioId, userId, "AAPL"), Times.Once);
    }

    private void SetAuthenticatedUser(string userId)
    {
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(new ClaimsIdentity(
                    [new Claim(ClaimTypes.NameIdentifier, userId)],
                    authenticationType: "Test"))
            }
        };
    }
}
