using FinanceAI.API.Controllers.v1;
using FinanceAI.Application.DTOs.Auth;
using FinanceAI.Application.Interfaces;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace FinanceAI.API.Tests;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _authService;
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _authService = new Mock<IAuthService>();
        _controller = new AuthController(_authService.Object);
    }

    // ── Register ────────────────────────────────────────────────

    [Fact]
    public async Task Register_ReturnsCreated_WhenRequestValid()
    {
        var request = new RegisterRequest
        {
            FullName = "Test User",
            Email = "user@example.com",
            Password = "P@ssword1",
            Age = 25
        };

        var result = await _controller.Register(request, CancellationToken.None);

        var objectResult = result.Should().BeOfType<ObjectResult>().Subject;
        objectResult.StatusCode.Should().Be(StatusCodes.Status201Created);
        objectResult.Value.Should().BeOfType<RegisterResponse>();
        _authService.Verify(s => s.RegisterAsync(request, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenModelStateInvalid()
    {
        var request = new RegisterRequest();
        _controller.ModelState.AddModelError("Email", "Email is required.");

        var result = await _controller.Register(request, CancellationToken.None);

        result.Should().BeOfType<BadRequestObjectResult>();
        _authService.Verify(s => s.RegisterAsync(It.IsAny<RegisterRequest>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenServiceThrowsInvalidOperation()
    {
        var request = new RegisterRequest
        {
            FullName = "Existing User",
            Email = "dup@example.com",
            Password = "P@ssword1",
            Age = 25
        };

        _authService
            .Setup(s => s.RegisterAsync(request, It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("Duplicate email."));

        var result = await _controller.Register(request, CancellationToken.None);

        var badRequest = result.Should().BeOfType<BadRequestObjectResult>().Subject;
        badRequest.StatusCode.Should().Be(StatusCodes.Status400BadRequest);
    }

    // ── Login ───────────────────────────────────────────────────

    [Fact]
    public async Task Login_ReturnsOkWithToken_WhenCredentialsValid()
    {
        var request = new LoginRequest
        {
            Email = "user@example.com",
            Password = "P@ssword1"
        };

        _authService
            .Setup(s => s.LoginAsync(request.Email, request.Password, It.IsAny<CancellationToken>()))
            .ReturnsAsync("access-token");

        var result = await _controller.Login(request, CancellationToken.None);

        var okResult = result.Should().BeOfType<OkObjectResult>().Subject;
        okResult.Value.Should().BeOfType<LoginResponse>().Which.AccessToken.Should().Be("access-token");
        _authService.Verify(s => s.LoginAsync(request.Email, request.Password, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Login_ReturnsUnauthorized_WhenCredentialsInvalid()
    {
        var request = new LoginRequest
        {
            Email = "user@example.com",
            Password = "wrong-password"
        };

        _authService
            .Setup(s => s.LoginAsync(request.Email, request.Password, It.IsAny<CancellationToken>()))
            .ThrowsAsync(new UnauthorizedAccessException("Invalid credentials."));

        var result = await _controller.Login(request, CancellationToken.None);

        result.Should().BeOfType<UnauthorizedResult>();
    }

    [Fact]
    public async Task Login_ReturnsBadRequest_WhenModelStateInvalid()
    {
        var request = new LoginRequest();
        _controller.ModelState.AddModelError("Email", "Email is required.");

        var result = await _controller.Login(request, CancellationToken.None);

        result.Should().BeOfType<BadRequestObjectResult>();
        _authService.Verify(s => s.LoginAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
