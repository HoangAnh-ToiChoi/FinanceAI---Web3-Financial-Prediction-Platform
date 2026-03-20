namespace FinanceAI.Domain.Entities;

public class Portfolio : BaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    public virtual User User { get; set; } = default!;
    public virtual ICollection<Holding> Holdings { get; set; } = new HashSet<Holding>();
}
