using System.ComponentModel.DataAnnotations;

namespace FinanceAI.Application.DTOs.Portfolio;

public sealed class CreatePortfolioRequest
{
    [Required(ErrorMessage = "Name is required.")]
    [MaxLength(100, ErrorMessage = "Name must be at most 100 characters.")]
    public string Name { get; init; } = string.Empty;

    [MaxLength(500, ErrorMessage = "Description cannot exceed 500 characters.")]
    public string? Description { get; init; }
}
