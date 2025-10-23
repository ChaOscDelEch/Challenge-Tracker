using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ChallengeTracker.Api.Dtos;
using ChallengeTracker.Api.Infrastructure.Data;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Api.Endpoints;

public static class ChallengeEndpoints
{
    public static void MapChallengeEndpoints(this IEndpointRouteBuilder routes)
    {
        var challenges = routes.MapGroup("/challenges").WithTags("Challenges");
        
        challenges.MapPost("/", CreateChallengeAsync)
            .RequireAuthorization()
            .WithName("CreateChallenge")
            .WithOpenApi();
            
        challenges.MapGet("/", GetChallengesAsync)
            .WithName("GetChallenges")
            .WithOpenApi();
            
        challenges.MapGet("/{id:int}", GetChallengeByIdAsync)
            .WithName("GetChallengeById")
            .WithOpenApi();
            
        challenges.MapPut("/{id:int}", UpdateChallengeAsync)
            .RequireAuthorization()
            .WithName("UpdateChallenge")
            .WithOpenApi();
            
        challenges.MapPost("/{id:int}:start", StartChallengeAsync)
            .RequireAuthorization()
            .WithName("StartChallenge")
            .WithOpenApi();
            
        challenges.MapPost("/{id:int}:complete", CompleteChallengeAsync)
            .RequireAuthorization()
            .WithName("CompleteChallenge")
            .WithOpenApi();
    }
    
    private static async Task<IResult> CreateChallengeAsync(
        CreateChallengeRequestDto request,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        // Validate date range if provided
        if (request.StartDate.HasValue && request.EndDate.HasValue && request.StartDate >= request.EndDate)
        {
            return Results.BadRequest(new { title = "Invalid date range", detail = "Start date must be before end date." });
        }
        
        var challenge = new Challenge
        {
            Title = request.Title,
            Description = request.Description,
            Visibility = request.Visibility,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            OwnerId = userId,
            Status = ChallengeStatus.Open,
            CreatedAt = DateTime.UtcNow
        };
        
        context.Challenges.Add(challenge);
        await context.SaveChangesAsync();
        
        // Load the challenge with owner info
        var createdChallenge = await context.Challenges
            .Include(c => c.Owner)
            .FirstAsync(c => c.Id == challenge.Id);
        
        var response = MapToChallengeDto(createdChallenge, userId, false);
        
        return Results.Created($"/challenges/{challenge.Id}", response);
    }
    
    private static async Task<IResult> GetChallengesAsync(
        ChallengeVisibility? visibility,
        ChallengeStatus? status,
        int? ownerId,
        bool? isMember,
        int page = 1,
        int pageSize = 20,
        ClaimsPrincipal? user = null,
        AppDbContext? context = null)
    {
        if (context == null) return Results.BadRequest("Context is required");
        
        var currentUserId = GetCurrentUserId(user);
        
        var query = context.Challenges
            .Include(c => c.Owner)
            .Include(c => c.Memberships)
            .AsQueryable();
        
        // Apply filters
        if (visibility.HasValue)
        {
            query = query.Where(c => c.Visibility == visibility.Value);
        }
        
        if (status.HasValue)
        {
            query = query.Where(c => c.Status == status.Value);
        }
        
        if (ownerId.HasValue)
        {
            query = query.Where(c => c.OwnerId == ownerId.Value);
        }
        
        if (isMember.HasValue && currentUserId.HasValue)
        {
            if (isMember.Value)
            {
                query = query.Where(c => c.Memberships.Any(m => m.UserId == currentUserId.Value && m.Status == MembershipStatus.Active));
            }
            else
            {
                query = query.Where(c => !c.Memberships.Any(m => m.UserId == currentUserId.Value && m.Status == MembershipStatus.Active));
            }
        }
        
        // If not authenticated, only show public challenges
        if (!currentUserId.HasValue)
        {
            query = query.Where(c => c.Visibility == ChallengeVisibility.Public);
        }
        
        var totalCount = await query.CountAsync();
        
        var challenges = await query
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new ChallengeListDto
            {
                Id = c.Id,
                Title = c.Title,
                Description = c.Description,
                Status = c.Status,
                Visibility = c.Visibility,
                CreatedAt = c.CreatedAt,
                StartDate = c.StartDate,
                EndDate = c.EndDate,
                OwnerName = c.Owner.DisplayName,
                MemberCount = c.Memberships.Count(m => m.Status == MembershipStatus.Active)
            })
            .ToListAsync();
        
        var response = new
        {
            challenges,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling((double)totalCount / pageSize)
        };
        
        return Results.Ok(response);
    }
    
    private static async Task<IResult> GetChallengeByIdAsync(
        int id,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var currentUserId = GetCurrentUserId(user);
        
        var challenge = await context.Challenges
            .Include(c => c.Owner)
            .Include(c => c.Memberships.Where(m => m.Status == MembershipStatus.Active))
            .FirstOrDefaultAsync(c => c.Id == id);
        
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        // Check if user can access this challenge
        if (challenge.Visibility == ChallengeVisibility.Private && 
            currentUserId != challenge.OwnerId && 
            !challenge.Memberships.Any(m => m.UserId == currentUserId))
        {
            return Results.NotFound();
        }
        
        var isMember = currentUserId.HasValue && challenge.Memberships.Any(m => m.UserId == currentUserId.Value);
        var response = MapToChallengeDto(challenge, currentUserId, isMember);
        
        return Results.Ok(response);
    }
    
    private static async Task<IResult> UpdateChallengeAsync(
        int id,
        UpdateChallengeRequestDto request,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var challenge = await context.Challenges
            .Include(c => c.Owner)
            .FirstOrDefaultAsync(c => c.Id == id);
        
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        if (challenge.OwnerId != userId)
        {
            return Results.Forbid();
        }
        
        // Update only provided fields
        if (!string.IsNullOrEmpty(request.Title))
        {
            challenge.Title = request.Title;
        }
        
        if (request.Description != null)
        {
            challenge.Description = request.Description;
        }
        
        if (request.Visibility.HasValue)
        {
            challenge.Visibility = request.Visibility.Value;
        }
        
        if (request.StartDate.HasValue)
        {
            challenge.StartDate = request.StartDate.Value;
        }
        
        if (request.EndDate.HasValue)
        {
            challenge.EndDate = request.EndDate.Value;
        }
        
        // Validate date range
        if (challenge.StartDate.HasValue && challenge.EndDate.HasValue && challenge.StartDate >= challenge.EndDate)
        {
            return Results.BadRequest(new { title = "Invalid date range", detail = "Start date must be before end date." });
        }
        
        await context.SaveChangesAsync();
        
        var response = MapToChallengeDto(challenge, userId, false);
        return Results.Ok(response);
    }
    
    private static async Task<IResult> StartChallengeAsync(
        int id,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var challenge = await context.Challenges
            .Include(c => c.Owner)
            .FirstOrDefaultAsync(c => c.Id == id);
        
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        if (challenge.OwnerId != userId)
        {
            return Results.Forbid();
        }
        
        if (!challenge.CanTransitionTo(ChallengeStatus.Running))
        {
            return Results.BadRequest(new { title = "Invalid status transition", detail = "Challenge cannot be started from its current status." });
        }
        
        challenge.Status = ChallengeStatus.Running;
        
        // Set start date if not already set
        if (!challenge.StartDate.HasValue)
        {
            challenge.StartDate = DateTime.UtcNow;
        }
        
        await context.SaveChangesAsync();
        
        var response = MapToChallengeDto(challenge, userId, false);
        return Results.Ok(response);
    }
    
    private static async Task<IResult> CompleteChallengeAsync(
        int id,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var challenge = await context.Challenges
            .Include(c => c.Owner)
            .FirstOrDefaultAsync(c => c.Id == id);
        
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        if (challenge.OwnerId != userId)
        {
            return Results.Forbid();
        }
        
        if (!challenge.CanTransitionTo(ChallengeStatus.Completed))
        {
            return Results.BadRequest(new { title = "Invalid status transition", detail = "Challenge cannot be completed from its current status." });
        }
        
        challenge.Status = ChallengeStatus.Completed;
        
        // Set end date if not already set
        if (!challenge.EndDate.HasValue)
        {
            challenge.EndDate = DateTime.UtcNow;
        }
        
        await context.SaveChangesAsync();
        
        var response = MapToChallengeDto(challenge, userId, false);
        return Results.Ok(response);
    }
    
    private static int? GetCurrentUserId(ClaimsPrincipal? user)
    {
        if (user == null) return null;
        
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }
    
    private static ChallengeDto MapToChallengeDto(Challenge challenge, int? currentUserId, bool isMember)
    {
        return new ChallengeDto
        {
            Id = challenge.Id,
            Title = challenge.Title,
            Description = challenge.Description,
            Status = challenge.Status,
            Visibility = challenge.Visibility,
            CreatedAt = challenge.CreatedAt,
            StartDate = challenge.StartDate,
            EndDate = challenge.EndDate,
            Owner = new UserDto
            {
                Id = challenge.Owner.Id,
                DisplayName = challenge.Owner.DisplayName,
                Email = challenge.Owner.Email,
                CreatedAt = challenge.Owner.CreatedAt
            },
            MemberCount = challenge.Memberships?.Count(m => m.Status == MembershipStatus.Active) ?? 0,
            IsOwner = currentUserId == challenge.OwnerId,
            IsMember = isMember
        };
    }
}