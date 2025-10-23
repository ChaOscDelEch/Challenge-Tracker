using System.ComponentModel.DataAnnotations;

namespace ChallengeTracker.Api.Dtos;

public record CreateProgressEntryRequestDto
{
    [Required]
    public int ChallengeId { get; init; }
    
    [Required]
    [Range(0.01, double.MaxValue, ErrorMessage = "Amount must be greater than 0")]
    public decimal Amount { get; init; }
    
    [StringLength(500)]
    public string? Note { get; init; }
    
    public DateTime? LoggedAt { get; init; }
}

public record UpdateProgressEntryRequestDto
{
    [Range(0.01, double.MaxValue, ErrorMessage = "Amount must be greater than 0")]
    public decimal? Amount { get; init; }
    
    [StringLength(500)]
    public string? Note { get; init; }
    
    public DateTime? LoggedAt { get; init; }
}

public record ProgressEntryDto
{
    public int Id { get; init; }
    public int UserId { get; init; }
    public int ChallengeId { get; init; }
    public decimal Amount { get; init; }
    public string? Note { get; init; }
    public DateTime LoggedAt { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime? UpdatedAt { get; init; }
    public UserDto User { get; init; } = null!;
    public string ChallengeTitle { get; init; } = string.Empty;
    public bool CanEdit { get; init; }
}

public record ProgressSummaryDto
{
    public int ChallengeId { get; init; }
    public string ChallengeTitle { get; init; } = string.Empty;
    public int UserId { get; init; }
    public string UserDisplayName { get; init; } = string.Empty;
    public decimal TotalAmount { get; init; }
    public int EntryCount { get; init; }
    public DateTime? LastEntryDate { get; init; }
    public decimal? TodayAmount { get; init; }
}