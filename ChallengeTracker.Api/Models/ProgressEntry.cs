using System.ComponentModel.DataAnnotations;

namespace ChallengeTracker.Api.Models;

public class ProgressEntry
{
    public int Id { get; set; }
    
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    
    public int ChallengeId { get; set; }
    public Challenge Challenge { get; set; } = null!;
    
    [Range(0.01, double.MaxValue, ErrorMessage = "Amount must be greater than 0")]
    public decimal Amount { get; set; }
    
    [StringLength(500)]
    public string? Note { get; set; }
    
    public DateTime LoggedAt { get; set; } = DateTime.UtcNow;
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    public DateTime? UpdatedAt { get; set; }
    
    // Business logic methods
    public bool CanEdit()
    {
        return DateTime.UtcNow <= CreatedAt.AddHours(24);
    }
}