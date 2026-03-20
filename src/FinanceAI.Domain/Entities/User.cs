namespace FinanceAI.Domain.Entities;

public class User : BaseEntity
{
    public string Email { get; set; } = string.Empty;
    public string? Password { get; set; }
    public string? Name { get; set; }
    public string? Image { get; set; }
    public string? Provider { get; set; }
    public string? ProviderId { get; set; }

    public virtual ICollection<Portfolio> Portfolios { get; set; } = new HashSet<Portfolio>();
    public virtual ICollection<Alert> Alerts { get; set; } = new HashSet<Alert>();
}
