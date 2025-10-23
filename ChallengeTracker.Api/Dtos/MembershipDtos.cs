using System.ComponentModel.DataAnnotations;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Dtos;

public record JoinChallengeRequestDto
{
    [Required]
    public int ChallengeId { get; init; }
}

public record MembershipDto
{
    public int Id { get; init; }
    public int UserId { get; init; }
    public int ChallengeId { get; init; }
    public MembershipStatus Status { get; init; }
    public DateTime JoinedAt { get; init; }
    public DateTime? ApprovedAt { get; init; }
    public DateTime? LeftAt { get; init; }
    public UserDto User { get; init; } = null!;
    public string ChallengeTitle { get; init; } = string.Empty;
}

public record ApproveMembershipRequestDto
{
    public bool Approve { get; init; } = true;
}