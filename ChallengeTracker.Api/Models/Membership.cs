using System.ComponentModel.DataAnnotations;

namespace ChallengeTracker.Api.Models;

public enum MembershipStatus
{
    Pending,
    Active,
    Left
}

public class Membership
{
    public int Id { get; set; }
    
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    
    public int ChallengeId { get; set; }
    public Challenge Challenge { get; set; } = null!;
    
    public MembershipStatus Status { get; set; } = MembershipStatus.Pending;
    
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    
    public DateTime? ApprovedAt { get; set; }
    
    public DateTime? LeftAt { get; set; }
}