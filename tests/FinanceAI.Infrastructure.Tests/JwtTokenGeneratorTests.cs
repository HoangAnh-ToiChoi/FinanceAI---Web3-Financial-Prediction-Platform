using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Text;
using FinanceAI.Domain.Entities;
using FinanceAI.Infrastructure.Authentication;
using FluentAssertions;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FinanceAI.Infrastructure.Tests;

public class JwtTokenGeneratorTests
{
    [Fact]
    public void GenerateToken_ReturnsSignedJwt_WhenUserIsValid()
    {
        var options = Options.Create(new JwtOptions
        {
            Issuer = "test-issuer",
            Audience = "test-audience",
            SecretKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64)),
            ExpiryMinutes = 60
        });

        var generator = new JwtTokenGenerator(options);
        var user = new User
        {
            Id = Guid.NewGuid().ToString(),
            Email = "user@example.com",
            Name = "Test User"
        };

        var token = generator.GenerateToken(user);

        token.Should().NotBeNullOrWhiteSpace();
        var parts = token.Split('.');
        parts.Length.Should().Be(3);
        parts.Should().AllSatisfy(part => part.Should().NotBeNullOrWhiteSpace());

        var keyBytes = Encoding.UTF8.GetBytes(options.Value.SecretKey);
        var validationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(keyBytes),
            ValidateIssuer = true,
            ValidIssuer = options.Value.Issuer,
            ValidateAudience = true,
            ValidAudience = options.Value.Audience,
            ValidateLifetime = false,
            ClockSkew = TimeSpan.Zero
        };

        var handler = new JwtSecurityTokenHandler();
        var principal = handler.ValidateToken(token, validationParameters, out var validatedToken);
        validatedToken.Should().BeOfType<JwtSecurityToken>();

        var jwt = (JwtSecurityToken)validatedToken;
        jwt.Header.Alg.Should().Be(SecurityAlgorithms.HmacSha256);
        jwt.Claims.Should().Contain(c => c.Type == JwtRegisteredClaimNames.Sub && c.Value == user.Id);
        jwt.Claims.Should().Contain(c => c.Type == JwtRegisteredClaimNames.Email && c.Value == user.Email);
        principal.Identity?.IsAuthenticated.Should().BeTrue();
    }
}
