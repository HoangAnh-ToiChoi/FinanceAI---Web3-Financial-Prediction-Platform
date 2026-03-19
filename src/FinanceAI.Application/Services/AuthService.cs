using System.Linq;
using FinanceAI.Application.DTOs.Auth;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace FinanceAI.Application.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthService(UserManager<ApplicationUser> userManager, IJwtTokenGenerator jwtTokenGenerator)
    {
        _userManager = userManager;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        _ = cancellationToken;

        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var user = new ApplicationUser(request.FullName, request.Email, request.Age);
        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            var errorMessage = string.Join("; ", result.Errors.Select(error => error.Description));
            throw new InvalidOperationException(string.IsNullOrWhiteSpace(errorMessage) ? "Registration failed." : errorMessage);
        }
    }

    public async Task<string> LoginAsync(string email, string password, CancellationToken cancellationToken = default)
    {
        _ = cancellationToken;

        var user = await _userManager.FindByEmailAsync(email);
        if (user is null)
        {
            throw new UnauthorizedAccessException("Invalid credentials.");
        }

        var passwordValid = await _userManager.CheckPasswordAsync(user, password);
        if (!passwordValid)
        {
            throw new UnauthorizedAccessException("Invalid credentials.");
        }

        return _jwtTokenGenerator.GenerateToken(user);
    }
}
