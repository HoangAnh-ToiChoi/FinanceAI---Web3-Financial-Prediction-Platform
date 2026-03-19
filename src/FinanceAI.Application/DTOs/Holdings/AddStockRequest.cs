using System.ComponentModel.DataAnnotations;

namespace FinanceAI.Application.DTOs.Holdings;

public sealed class AddStockRequest
{
    [Required(ErrorMessage = "Ticker is required.")]
    [StringLength(20, MinimumLength = 1, ErrorMessage = "Ticker must be between 1 and 20 characters.")]
    public string Ticker { get; init; } = string.Empty;

    [Range(typeof(decimal), "0.0001", "79228162514264337593543950335", ErrorMessage = "Quantity must be positive.")]
    public decimal Quantity { get; init; }

    [Range(typeof(decimal), "0", "79228162514264337593543950335", ErrorMessage = "AverageBuyPrice cannot be negative.")]
    public decimal AverageBuyPrice { get; init; }
}
