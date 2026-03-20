using FinanceAI.Application.DTOs.Market;
using FinanceAI.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace FinanceAI.API.Controllers.v1;

[ApiController]
[Route("api/stocks")]
public sealed class StocksController : ControllerBase
{
    private readonly IStockMarketService _stockMarketService;
    private readonly IAIService _aiService;

    public StocksController(IStockMarketService stockMarketService, IAIService aiService)
    {
        _stockMarketService = stockMarketService;
        _aiService = aiService;
    }

    [HttpGet("{ticker}")]
    [ProducesResponseType(typeof(StockProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetStockProfile([FromRoute] string ticker)
    {
        try
        {
            var stockProfile = await _stockMarketService.GetStockProfileAsync(ticker);
            return Ok(stockProfile);
        }
        catch (ArgumentException ex)
        {
            return CreateBadRequest("Invalid stock request.", ex.Message);
        }
        catch (KeyNotFoundException ex)
        {
            return CreateNotFound("Stock not found.", ex.Message);
        }
    }

    [HttpGet("{ticker}/history")]
    [ProducesResponseType(typeof(IReadOnlyList<HistoricalDataDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHistoricalData([FromRoute] string ticker, [FromQuery] string period = "1M")
    {
        try
        {
            var historicalData = await _stockMarketService.GetHistoricalDataAsync(ticker, period);
            return Ok(historicalData);
        }
        catch (ArgumentException ex)
        {
            return CreateBadRequest("Invalid stock request.", ex.Message);
        }
        catch (KeyNotFoundException ex)
        {
            return CreateNotFound("Stock not found.", ex.Message);
        }
    }

    [HttpGet("trending")]
    [ProducesResponseType(typeof(IReadOnlyList<StockProfileDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTrendingStocks()
    {
        var trendingStocks = await _stockMarketService.GetTrendingStocksAsync();
        return Ok(trendingStocks);
    }

    [HttpGet("{ticker}/prediction")]
    [HttpGet("/api/v1/stocks/{ticker}/prediction")]
    [ProducesResponseType(typeof(PredictionResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPrediction([FromRoute] string ticker)
    {
        var prediction = await _aiService.GetStockPredictionAsync(ticker);
        return Ok(prediction);
    }

    private BadRequestObjectResult CreateBadRequest(string title, string detail)
    {
        return BadRequest(new ProblemDetails
        {
            Title = title,
            Detail = detail,
            Status = StatusCodes.Status400BadRequest
        });
    }

    private NotFoundObjectResult CreateNotFound(string title, string detail)
    {
        return NotFound(new ProblemDetails
        {
            Title = title,
            Detail = detail,
            Status = StatusCodes.Status404NotFound
        });
    }
}
