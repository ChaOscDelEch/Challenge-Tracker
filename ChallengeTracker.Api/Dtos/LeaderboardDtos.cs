namespace ChallengeTracker.Api.Dtos;

public record LeaderboardEntryDto
{
    public int UserId { get; init; }
    public string DisplayName { get; init; } = string.Empty;
    public decimal TotalProgress { get; init; }
    public int EntryCount { get; init; }
    public DateTime? LastEntryDate { get; init; }
    public int Rank { get; init; }
}

public record LeaderboardDto
{
    public int ChallengeId { get; init; }
    public string ChallengeTitle { get; init; } = string.Empty;
    public string Period { get; init; } = string.Empty;
    public DateTime GeneratedAt { get; init; }
    public List<LeaderboardEntryDto> Entries { get; init; } = new();
    public int TotalParticipants { get; init; }
}