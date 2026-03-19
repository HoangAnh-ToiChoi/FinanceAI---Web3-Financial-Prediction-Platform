using System.Security.Claims;
using FinanceAI.Application.DTOs.Portfolio;
using FinanceAI.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FinanceAI.API.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/portfolios")]
public sealed class PortfolioController : ControllerBase
{
    private readonly IPortfolioService _portfolioService;

    public PortfolioController(IPortfolioService portfolioService)
    {
        _portfolioService = portfolioService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(PortfolioResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Create(
        [FromBody] CreatePortfolioRequest request,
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

        try
        {
            var portfolio = await _portfolioService.CreatePortfolioAsync(userId, request);
            return StatusCode(StatusCodes.Status201Created, portfolio);
        }
        catch (ArgumentException ex)
        {
            return CreateBadRequest("Invalid portfolio request.", ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return CreateBadRequest("Portfolio request could not be processed.", ex.Message);
        }
        catch (Exception)
        {
            return CreateBadRequest("Portfolio request failed.", "The portfolio could not be processed.");
        }
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<PortfolioResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken = default)
    {
        _ = cancellationToken;

        if (!TryGetUserId(out var userId, out var unauthorizedResult))
        {
            return unauthorizedResult!;
        }

        try
        {
            var portfolios = await _portfolioService.GetUserPortfoliosAsync(userId);
            return Ok(portfolios);
        }
        catch (ArgumentException ex)
        {
            return CreateBadRequest("Invalid portfolio request.", ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return CreateBadRequest("Portfolio request could not be processed.", ex.Message);
        }
        catch (Exception)
        {
            return CreateBadRequest("Portfolio request failed.", "The portfolio list could not be retrieved.");
        }
    }

    private bool TryGetUserId(out Guid userId, out IActionResult? errorResult)
    {
        userId = Guid.Empty;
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

        if (!Guid.TryParse(userIdValue, out userId))
        {
            errorResult = Unauthorized(new ProblemDetails
            {
                Title = "Unauthorized.",
                Detail = "User identifier claim is invalid.",
                Status = StatusCodes.Status401Unauthorized
            });
            return false;
        }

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
}
