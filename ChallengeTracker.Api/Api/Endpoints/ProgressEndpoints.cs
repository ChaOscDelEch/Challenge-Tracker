using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ChallengeTracker.Api.Dtos;
using ChallengeTracker.Api.Infrastructure.Data;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Api.Endpoints;

public static class ProgressEndpoints
{
    public static void MapProgressEndpoints(this IEndpointRouteBuilder routes)
    {
        var progress = routes.MapGroup("/progress-entries").WithTags("Progress");
        
        progress.MapPost("/", CreateProgressEntryAsync)
            .RequireAuthorization()
            .WithName("CreateProgressEntry")
            .WithOpenApi();
            
        progress.MapGet("/challenges/{challengeId:int}", GetChallengeProgressAsync)
            .WithName("GetChallengeProgress")
            .WithOpenApi();
            
        progress.MapGet("/my", GetMyProgressAsync)
            .RequireAuthorization()
            .WithName("GetMyProgress")
            .WithOpenApi();
            
        progress.MapGet("/{id:int}", GetProgressEntryByIdAsync)
            .RequireAuthorization()
            .WithName("GetProgressEntryById")
            .WithOpenApi();
            
        progress.MapPatch("/{id:int}", UpdateProgressEntryAsync)
            .RequireAuthorization()
            .WithName("UpdateProgressEntry")
            .WithOpenApi();
            
        progress.MapDelete("/{id:int}", DeleteProgressEntryAsync)
            .RequireAuthorization()
            .WithName("DeleteProgressEntry")
            .WithOpenApi();
    }
    
    private static async Task<IResult> CreateProgressEntryAsync(
        CreateProgressEntryRequestDto request,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        // Validate challenge exists and user is a member
        var challenge = await context.Challenges
            .Include(c => c.Memberships)
            .FirstOrDefaultAsync(c => c.Id == request.ChallengeId);
        
        if (challenge == null)
        {
            return Results.NotFound(new { title = "Challenge not found" });
        }
        
        // Check if user is owner or active member
        var isOwner = challenge.OwnerId == userId;
        var isMember = challenge.Memberships.Any(m => m.UserId == userId && m.Status == MembershipStatus.Active);
        
        if (!isOwner && !isMember)
        {
            return Results.Forbid();
        }
        
        // Determine logged date (default to today if not specified)
        var loggedAt = request.LoggedAt?.Date ?? DateTime.UtcNow.Date;
        
        // Validate date is within challenge window
        if (!challenge.IsWithinWindow(loggedAt))
        {
            return Results.BadRequest(new 
            { 
                title = "Invalid date", 
                detail = "Progress entry date must be within the challenge time window." 
            });
        }
        
        // Check for existing entry on the same day
        var existingEntry = await context.ProgressEntries
            .FirstOrDefaultAsync(p => p.UserId == userId && 
                                     p.ChallengeId == request.ChallengeId && 
                                     p.LoggedAt.Date == loggedAt.Date);
        
        if (existingEntry != null)
        {
            return Results.Conflict(new 
            { 
                title = "Entry already exists", 
                detail = "You can only log one progress entry per day per challenge." 
            });
        }
        
        // Validate amount is positive
        if (request.Amount <= 0)
        {
            return Results.BadRequest(new 
            { 
                title = "Invalid amount", 
                detail = "Progress amount must be greater than 0." 
            });
        }
        
        // Create the progress entry
        var progressEntry = new ProgressEntry
        {
            UserId = userId,
            ChallengeId = request.ChallengeId,
            Amount = request.Amount,
            Note = request.Note,
            LoggedAt = loggedAt,
            CreatedAt = DateTime.UtcNow
        };
        
        context.ProgressEntries.Add(progressEntry);
        await context.SaveChangesAsync();
        
        // Load the entry with related data
        var createdEntry = await context.ProgressEntries
            .Include(p => p.User)
            .Include(p => p.Challenge)
            .FirstAsync(p => p.Id == progressEntry.Id);
        
        var response = MapToProgressEntryDto(createdEntry);
        return Results.Created($"/progress-entries/{progressEntry.Id}", response);
    }
    
    private static async Task<IResult> GetChallengeProgressAsync(
        int challengeId,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var currentUserId = GetCurrentUserId(user);
        
        var challenge = await context.Challenges
            .Include(c => c.Memberships)
            .FirstOrDefaultAsync(c => c.Id == challengeId);
        
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        // Check if user can access this challenge progress
        if (challenge.Visibility == ChallengeVisibility.Private)
        {
            var isOwner = currentUserId == challenge.OwnerId;
            var isMember = currentUserId.HasValue && 
                          challenge.Memberships.Any(m => m.UserId == currentUserId.Value && m.Status == MembershipStatus.Active);
            
            if (!isOwner && !isMember)
            {
                return Results.NotFound();
            }
        }
        
        var progressEntries = await context.ProgressEntries
            .Include(p => p.User)
            .Where(p => p.ChallengeId == challengeId)
            .OrderByDescending(p => p.LoggedAt)
            .ThenByDescending(p => p.CreatedAt)
            .ToListAsync();
        
        var response = progressEntries.Select(MapToProgressEntryDto).ToList();
        return Results.Ok(response);
    }
    
    private static async Task<IResult> GetMyProgressAsync(
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var progressEntries = await context.ProgressEntries
            .Include(p => p.User)
            .Include(p => p.Challenge)
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.LoggedAt)
            .ThenByDescending(p => p.CreatedAt)
            .ToListAsync();
        
        var response = progressEntries.Select(MapToProgressEntryDto).ToList();
        return Results.Ok(response);
    }
    
    private static async Task<IResult> GetProgressEntryByIdAsync(
        int id,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var progressEntry = await context.ProgressEntries
            .Include(p => p.User)
            .Include(p => p.Challenge)
            .FirstOrDefaultAsync(p => p.Id == id);
        
        if (progressEntry == null)
        {
            return Results.NotFound();
        }
        
        // Only the owner can view their own progress entries
        if (progressEntry.UserId != userId)
        {
            return Results.Forbid();
        }
        
        var response = MapToProgressEntryDto(progressEntry);
        return Results.Ok(response);
    }
    
    private static async Task<IResult> UpdateProgressEntryAsync(
        int id,
        UpdateProgressEntryRequestDto request,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var progressEntry = await context.ProgressEntries
            .Include(p => p.User)
            .Include(p => p.Challenge)
            .FirstOrDefaultAsync(p => p.Id == id);
        
        if (progressEntry == null)
        {
            return Results.NotFound();
        }
        
        // Only the owner can edit their own progress entries
        if (progressEntry.UserId != userId)
        {
            return Results.Forbid();
        }
        
        // Check if entry can still be edited (24h limit)
        if (!progressEntry.CanEdit())
        {
            return Results.BadRequest(new 
            { 
                title = "Edit time expired", 
                detail = "Progress entries can only be edited within 24 hours of creation." 
            });
        }
        
        // Update provided fields
        if (request.Amount.HasValue)
        {
            if (request.Amount.Value <= 0)
            {
                return Results.BadRequest(new 
                { 
                    title = "Invalid amount", 
                    detail = "Progress amount must be greater than 0." 
                });
            }
            progressEntry.Amount = request.Amount.Value;
        }
        
        if (request.Note != null)
        {
            progressEntry.Note = request.Note;
        }
        
        if (request.LoggedAt.HasValue)
        {
            var newLoggedDate = request.LoggedAt.Value.Date;
            
            // Validate new date is within challenge window
            if (!progressEntry.Challenge.IsWithinWindow(newLoggedDate))
            {
                return Results.BadRequest(new 
                { 
                    title = "Invalid date", 
                    detail = "Progress entry date must be within the challenge time window." 
                });
            }
            
            // Check for conflicts with other entries on the new date
            if (newLoggedDate != progressEntry.LoggedAt.Date)
            {
                var conflictEntry = await context.ProgressEntries
                    .FirstOrDefaultAsync(p => p.UserId == userId && 
                                             p.ChallengeId == progressEntry.ChallengeId && 
                                             p.LoggedAt.Date == newLoggedDate.Date &&
                                             p.Id != progressEntry.Id);
                
                if (conflictEntry != null)
                {
                    return Results.Conflict(new 
                    { 
                        title = "Date conflict", 
                        detail = "You already have a progress entry for this date." 
                    });
                }
            }
            
            progressEntry.LoggedAt = newLoggedDate;
        }
        
        progressEntry.UpdatedAt = DateTime.UtcNow;
        await context.SaveChangesAsync();
        
        var response = MapToProgressEntryDto(progressEntry);
        return Results.Ok(response);
    }
    
    private static async Task<IResult> DeleteProgressEntryAsync(
        int id,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var progressEntry = await context.ProgressEntries
            .Include(p => p.User)
            .Include(p => p.Challenge)
            .FirstOrDefaultAsync(p => p.Id == id);
        
        if (progressEntry == null)
        {
            return Results.NotFound();
        }
        
        // Only the owner can delete their own progress entries
        if (progressEntry.UserId != userId)
        {
            return Results.Forbid();
        }
        
        // Check if entry can still be edited/deleted (24h limit)
        if (!progressEntry.CanEdit())
        {
            return Results.BadRequest(new 
            { 
                title = "Edit time expired", 
                detail = "Progress entries can only be deleted within 24 hours of creation." 
            });
        }
        
        context.ProgressEntries.Remove(progressEntry);
        await context.SaveChangesAsync();
        
        return Results.NoContent();
    }
    
    private static int? GetCurrentUserId(ClaimsPrincipal? user)
    {
        if (user == null) return null;
        
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }
    
    private static ProgressEntryDto MapToProgressEntryDto(ProgressEntry progressEntry)
    {
        return new ProgressEntryDto
        {
            Id = progressEntry.Id,
            UserId = progressEntry.UserId,
            ChallengeId = progressEntry.ChallengeId,
            Amount = progressEntry.Amount,
            Note = progressEntry.Note,
            LoggedAt = progressEntry.LoggedAt,
            CreatedAt = progressEntry.CreatedAt,
            UpdatedAt = progressEntry.UpdatedAt,
            User = new UserDto
            {
                Id = progressEntry.User.Id,
                DisplayName = progressEntry.User.DisplayName,
                Email = progressEntry.User.Email,
                CreatedAt = progressEntry.User.CreatedAt
            },
            ChallengeTitle = progressEntry.Challenge.Title,
            CanEdit = progressEntry.CanEdit()
        };
    }
}