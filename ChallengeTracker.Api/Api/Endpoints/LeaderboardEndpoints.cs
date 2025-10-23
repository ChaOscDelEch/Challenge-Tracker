using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ChallengeTracker.Api.Dtos;
using ChallengeTracker.Api.Infrastructure.Data;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Api.Endpoints;

internal record LeaderboardParticipant(
    int UserId,
    string DisplayName,
    decimal TotalProgress,
    int EntryCount,
    DateTime? LastEntryDate
);

public static class LeaderboardEndpoints
{
    public static void MapLeaderboardEndpoints(this IEndpointRouteBuilder routes)
    {
        var leaderboards = routes.MapGroup("/leaderboards").WithTags("Leaderboards");
        
        leaderboards.MapGet("/challenges/{challengeId:int}", GetChallengeLeaderboardAsync)
            .WithName("GetChallengeLeaderboard")
            .WithOpenApi();
    }
    
    private static async Task<IResult> GetChallengeLeaderboardAsync(
        int challengeId,
        string period = "total",
        int limit = 50,
        ClaimsPrincipal? user = null,
        AppDbContext? context = null)
    {
        if (context == null) return Results.BadRequest("Context is required");
        
        var currentUserId = GetCurrentUserId(user);
        
        // Validate challenge exists and user can access it
        var challenge = await context.Challenges
            .Include(c => c.Memberships.Where(m => m.Status == MembershipStatus.Active))
            .FirstOrDefaultAsync(c => c.Id == challengeId);
        
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        // Check if user can access this challenge leaderboard
        if (challenge.Visibility == ChallengeVisibility.Private)
        {
            var isOwner = currentUserId == challenge.OwnerId;
            var isMember = currentUserId.HasValue && 
                          challenge.Memberships.Any(m => m.UserId == currentUserId.Value);
            
            if (!isOwner && !isMember)
            {
                return Results.NotFound();
            }
        }
        
        // Validate period parameter
        if (period != "total")
        {
            return Results.BadRequest(new 
            { 
                title = "Invalid period", 
                detail = "Only 'total' period is currently supported." 
            });
        }
        
        // Get all active members (including owner if they're tracking progress)
        var activeMemberIds = challenge.Memberships.Select(m => m.UserId).ToList();
        if (!activeMemberIds.Contains(challenge.OwnerId))
        {
            activeMemberIds.Add(challenge.OwnerId);
        }
        
        // Get participants with progress entries
        var participantsWithProgress = await context.ProgressEntries
            .Include(p => p.User)
            .Where(p => p.ChallengeId == challengeId && activeMemberIds.Contains(p.UserId))
            .GroupBy(p => new { p.UserId, p.User.DisplayName })
            .Select(g => new LeaderboardParticipant(
                g.Key.UserId,
                g.Key.DisplayName,
                g.Sum(p => p.Amount),
                g.Count(),
                g.Max(p => p.LoggedAt)
            ))
            .ToListAsync();
        
        // Add users with no progress entries (0 progress)
        var usersWithProgress = participantsWithProgress.Select(x => x.UserId).ToHashSet();
        var participantsWithoutProgress = await context.Users
            .Where(u => activeMemberIds.Contains(u.Id) && !usersWithProgress.Contains(u.Id))
            .Select(u => new LeaderboardParticipant(
                u.Id,
                u.DisplayName,
                0m,
                0,
                null
            ))
            .ToListAsync();
        
        // Combine and rank all participants
        var allParticipants = participantsWithProgress
            .Concat(participantsWithoutProgress)
            .OrderByDescending(x => x.TotalProgress)
            .ThenByDescending(x => x.LastEntryDate)
            .ThenBy(x => x.DisplayName)
            .Take(limit)
            .ToList();
        
        // Assign ranks
        var entries = new List<LeaderboardEntryDto>();
        var currentRank = 1;
        decimal? previousProgress = null;
        
        for (int i = 0; i < allParticipants.Count; i++)
        {
            var participant = allParticipants[i];
            
            // Update rank only if progress is different from previous
            if (previousProgress.HasValue && participant.TotalProgress < previousProgress)
            {
                currentRank = i + 1;
            }
            
            entries.Add(new LeaderboardEntryDto
            {
                UserId = participant.UserId,
                DisplayName = participant.DisplayName,
                TotalProgress = participant.TotalProgress,
                EntryCount = participant.EntryCount,
                LastEntryDate = participant.LastEntryDate,
                Rank = currentRank
            });
            
            previousProgress = participant.TotalProgress;
        }
        
        var leaderboard = new LeaderboardDto
        {
            ChallengeId = challengeId,
            ChallengeTitle = challenge.Title,
            Period = period,
            GeneratedAt = DateTime.UtcNow,
            Entries = entries,
            TotalParticipants = activeMemberIds.Count
        };
        
        return Results.Ok(leaderboard);
    }
    
    private static int? GetCurrentUserId(ClaimsPrincipal? user)
    {
        if (user == null) return null;
        
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }
}