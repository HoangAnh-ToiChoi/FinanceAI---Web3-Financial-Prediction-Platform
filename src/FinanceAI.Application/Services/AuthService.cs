using FinanceAI.Application.DTOs.Auth;
using FinanceAI.Application.Interfaces;
using FinanceAI.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FinanceAI.Application.Services;

public class AuthService : IAuthService
{
    private readonly IApplicationDbContext _context;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthService(IApplicationDbContext context, IJwtTokenGenerator jwtTokenGenerator)
    {
        _context = context;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null)
        {
            throw new ArgumentNullException(nameof(request));
        }

        var existingUser = await _context.Users
            .SingleOrDefaultAsync(user => user.Email == request.Email, cancellationToken);

        if (existingUser is not null)
        {
            throw new InvalidOperationException("Email is already in use.");
        }

        var user = new User
        {
            Email = request.Email,
            Password = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Name = request.FullName,
            Provider = "credentials"
        };

        await _context.Users.AddAsync(user, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<string> LoginAsync(string email, string password, CancellationToken cancellationToken = default)
    {
        var user = await _context.Users
            .SingleOrDefaultAsync(entity => entity.Email == email, cancellationToken);

        if (user is null || string.IsNullOrWhiteSpace(user.Password))
        {
            throw new UnauthorizedAccessException("Invalid credentials.");
        }

        var isValid = BCrypt.Net.BCrypt.Verify(password, user.Password);
        if (!isValid)
        {
            throw new UnauthorizedAccessException("Invalid credentials.");
        }

        return _jwtTokenGenerator.GenerateToken(user);
    }
}
