namespace FinanceAI.Domain.Entities;

public class Alert : BaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public string Ticker { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public decimal TargetPrice { get; set; }
    public bool Enabled { get; set; } = true;
    public bool Triggered { get; set; }
    public DateTime? TriggeredAt { get; set; }

    public virtual User User { get; set; } = default!;
}
