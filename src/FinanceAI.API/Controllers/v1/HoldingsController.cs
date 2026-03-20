using System.Security.Claims;
using FinanceAI.Application.DTOs.Holdings;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Exceptions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FinanceAI.API.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/holdings")]
public sealed class HoldingsController : ControllerBase
{
    private readonly IHoldingsService _holdingsService;

    public HoldingsController(IHoldingsService holdingsService)
    {
        _holdingsService = holdingsService;
    }

    [HttpPost("{portfolioId}")]
    [ProducesResponseType(typeof(HoldingResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddHolding(
        [FromRoute] string portfolioId,
        [FromBody] AddHoldingRequest request,
        CancellationToken cancellationToken = default)
    {
        _ = cancellationToken;

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        if (!TryGetUserId(out var userId, out var unauthorizedResult))
        {
            return unauthorizedResult!;
        }

        Task<HoldingResponse> addHoldingTask;
        if (string.Equals(request.Type?.Trim(), "stock", StringComparison.OrdinalIgnoreCase))
        {
            addHoldingTask = _holdingsService.AddStockAsync(portfolioId, userId, new AddStockRequest
            {
                Ticker = request.Ticker,
                Quantity = request.Quantity,
                AverageBuyPrice = request.AvgPrice
            });
        }
        else if (string.Equals(request.Type?.Trim(), "crypto", StringComparison.OrdinalIgnoreCase))
        {
            addHoldingTask = _holdingsService.AddCryptoAsync(portfolioId, userId, new AddCryptoRequest
            {
                ContractAddress = request.Ticker,
                ChainId = 1,
                Symbol = request.Ticker,
                Quantity = request.Quantity,
                AverageBuyPrice = request.AvgPrice
            });
        }
        else
        {
            return CreateBadRequest("Invalid holding type.", "Type must be either 'stock' or 'crypto'.");
        }

        try
        {
            var holding = await addHoldingTask;
            return StatusCode(StatusCodes.Status201Created, holding);
        }
        catch (KeyNotFoundException ex)
        {
            return CreateNotFound("Portfolio not found.", ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return CreateForbidden("Forbidden.", ex.Message);
        }
        catch (DomainException ex)
        {
            return CreateBadRequest("Invalid holding request.", ex.Message);
        }
        catch (ArgumentException ex)
        {
            return CreateBadRequest("Invalid holding request.", ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return CreateBadRequest("Holding request could not be processed.", ex.Message);
        }
    }

    [HttpGet("{portfolioId}")]
    [ProducesResponseType(typeof(IReadOnlyList<HoldingResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAll(
        [FromRoute] string portfolioId,
        CancellationToken cancellationToken = default)
    {
        _ = cancellationToken;

        if (!TryGetUserId(out var userId, out var unauthorizedResult))
        {
            return unauthorizedResult!;
        }

        try
        {
            var holdings = await _holdingsService.GetPortfolioHoldingsAsync(portfolioId, userId);
            return Ok(holdings);
        }
        catch (KeyNotFoundException ex)
        {
            return CreateNotFound("Portfolio not found.", ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return CreateForbidden("Forbidden.", ex.Message);
        }
    }

    [HttpDelete("/api/v1/portfolios/{portfolioId}/holdings/{ticker}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteHolding(
        [FromRoute] string portfolioId,
        [FromRoute] string ticker,
        CancellationToken cancellationToken = default)
    {
        _ = cancellationToken;

        if (!TryGetUserId(out var userId, out var unauthorizedResult))
        {
            return unauthorizedResult!;
        }

        try
        {
            var removed = await _holdingsService.RemoveHoldingAsync(portfolioId, userId, ticker);
            if (!removed)
            {
                return CreateNotFound("Holding not found.", $"Holding with ticker '{ticker}' was not found in this portfolio.");
            }

            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return CreateNotFound("Portfolio not found.", ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return CreateForbidden("Forbidden.", ex.Message);
        }
        catch (ArgumentException ex)
        {
            return CreateBadRequest("Invalid holding request.", ex.Message);
        }
    }

    private bool TryGetUserId(out string userId, out IActionResult? errorResult)
    {
        userId = string.Empty;
        errorResult = null;

        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userIdValue))
        {
            errorResult = Unauthorized(new ProblemDetails
            {
                Title = "Unauthorized.",
                Detail = "User identifier claim is missing.",
                Status = StatusCodes.Status401Unauthorized
            });
            return false;
        }

        userId = userIdValue;
        return true;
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

    private ObjectResult CreateForbidden(string title, string detail)
    {
        return StatusCode(StatusCodes.Status403Forbidden, new ProblemDetails
        {
            Title = title,
            Detail = detail,
            Status = StatusCodes.Status403Forbidden
        });
    }
}
