using System.ComponentModel.DataAnnotations;

namespace FinanceAI.Application.DTOs.Holdings;

public sealed class AddCryptoRequest
{
    [Required(ErrorMessage = "ContractAddress is required.")]
    [StringLength(100, MinimumLength = 1, ErrorMessage = "ContractAddress must be between 1 and 100 characters.")]
    public string ContractAddress { get; init; } = string.Empty;

    [Range(1, int.MaxValue, ErrorMessage = "ChainId must be positive.")]
    public int ChainId { get; init; }

    [Required(ErrorMessage = "Symbol is required.")]
    [StringLength(20, MinimumLength = 1, ErrorMessage = "Symbol must be between 1 and 20 characters.")]
    public string Symbol { get; init; } = string.Empty;

    [Range(typeof(decimal), "0.0001", "79228162514264337593543950335", ErrorMessage = "Quantity must be positive.")]
    public decimal Quantity { get; init; }

    [Range(typeof(decimal), "0", "79228162514264337593543950335", ErrorMessage = "AverageBuyPrice cannot be negative.")]
    public decimal AverageBuyPrice { get; init; }
}
