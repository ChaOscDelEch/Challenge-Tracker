using System.ComponentModel.DataAnnotations;

namespace ChallengeTracker.Api.Models;

public enum ChallengeStatus
{
    Open,
    Running,
    Completed
}

public enum ChallengeVisibility
{
    Public,
    Private
}

public class Challenge
{
    public int Id { get; set; }
    
    [Required]
    [StringLength(200)]
    public string Title { get; set; } = string.Empty;
    
    [StringLength(1000)]
    public string? Description { get; set; }
    
    public ChallengeStatus Status { get; set; } = ChallengeStatus.Open;
    
    public ChallengeVisibility Visibility { get; set; } = ChallengeVisibility.Public;
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    public DateTime? StartDate { get; set; }
    
    public DateTime? EndDate { get; set; }
    
    // Owner of the challenge
    public int OwnerId { get; set; }
    public User Owner { get; set; } = null!;
    
    // Navigation properties
    public ICollection<Membership> Memberships { get; set; } = new List<Membership>();
    public ICollection<ProgressEntry> ProgressEntries { get; set; } = new List<ProgressEntry>();
    
    // Business logic methods
    public bool IsWithinWindow(DateTime date)
    {
        if (StartDate == null || EndDate == null) return false;
        return date >= StartDate && date <= EndDate;
    }
    
    public bool CanTransitionTo(ChallengeStatus newStatus)
    {
        return Status switch
        {
            ChallengeStatus.Open => newStatus == ChallengeStatus.Running,
            ChallengeStatus.Running => newStatus == ChallengeStatus.Completed,
            ChallengeStatus.Completed => false,
            _ => false
        };
    }
}