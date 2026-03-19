using FinanceAI.Domain.Entities;

namespace FinanceAI.Application.Interfaces;

public interface IJwtTokenGenerator
{
    string GenerateToken(ApplicationUser user);
}
