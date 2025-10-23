using System.ComponentModel.DataAnnotations;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Dtos;

public record CreateChallengeRequestDto
{
    [Required]
    [StringLength(200, MinimumLength = 3)]
    public string Title { get; init; } = string.Empty;
    
    [StringLength(1000)]
    public string? Description { get; init; }
    
    public ChallengeVisibility Visibility { get; init; } = ChallengeVisibility.Public;
    
    public DateTime? StartDate { get; init; }
    
    public DateTime? EndDate { get; init; }
}

public record UpdateChallengeRequestDto
{
    [StringLength(200, MinimumLength = 3)]
    public string? Title { get; init; }
    
    [StringLength(1000)]
    public string? Description { get; init; }
    
    public ChallengeVisibility? Visibility { get; init; }
    
    public DateTime? StartDate { get; init; }
    
    public DateTime? EndDate { get; init; }
}

public record ChallengeDto
{
    public int Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string? Description { get; init; }
    public ChallengeStatus Status { get; init; }
    public ChallengeVisibility Visibility { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime? StartDate { get; init; }
    public DateTime? EndDate { get; init; }
    public UserDto Owner { get; init; } = null!;
    public int MemberCount { get; init; }
    public bool IsOwner { get; init; }
    public bool IsMember { get; init; }
}

public record ChallengeListDto
{
    public int Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string? Description { get; init; }
    public ChallengeStatus Status { get; init; }
    public ChallengeVisibility Visibility { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime? StartDate { get; init; }
    public DateTime? EndDate { get; init; }
    public string OwnerName { get; init; } = string.Empty;
    public int MemberCount { get; init; }
}

public record ChallengeFilterDto
{
    public ChallengeVisibility? Visibility { get; init; }
    public ChallengeStatus? Status { get; init; }
    public int? OwnerId { get; init; }
    public bool? IsMember { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}