using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ChallengeTracker.Api.Dtos;
using ChallengeTracker.Api.Infrastructure.Data;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Api.Endpoints;

public static class MembershipEndpoints
{
    public static void MapMembershipEndpoints(this IEndpointRouteBuilder routes)
    {
        var memberships = routes.MapGroup("/memberships").WithTags("Memberships");
        
        memberships.MapPost("/", JoinChallengeAsync)
            .RequireAuthorization()
            .WithName("JoinChallenge")
            .WithOpenApi();
            
        memberships.MapDelete("/{id:int}", LeaveChallengeAsync)
            .RequireAuthorization()
            .WithName("LeaveChallenge")
            .WithOpenApi();
            
        memberships.MapPatch("/{id:int}", ApproveMembershipAsync)
            .RequireAuthorization()
            .WithName("ApproveMembership")
            .WithOpenApi();
            
        memberships.MapGet("/challenges/{challengeId:int}", GetChallengeMembersAsync)
            .WithName("GetChallengeMembers")
            .WithOpenApi();
            
        memberships.MapGet("/my", GetMyMembershipsAsync)
            .RequireAuthorization()
            .WithName("GetMyMemberships")
            .WithOpenApi();
    }
    
    private static async Task<IResult> JoinChallengeAsync(
        JoinChallengeRequestDto request,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var challenge = await context.Challenges.FindAsync(request.ChallengeId);
        if (challenge == null)
        {
            return Results.NotFound(new { title = "Challenge not found" });
        }
        
        // Check if user is the owner
        if (challenge.OwnerId == userId)
        {
            return Results.BadRequest(new { title = "Cannot join own challenge", detail = "You cannot join a challenge you own." });
        }
        
        // Check if user is already a member
        var existingMembership = await context.Memberships
            .FirstOrDefaultAsync(m => m.UserId == userId && m.ChallengeId == request.ChallengeId);
        
        if (existingMembership != null)
        {
            if (existingMembership.Status == MembershipStatus.Active)
            {
                return Results.Conflict(new { title = "Already a member", detail = "You are already a member of this challenge." });
            }
            
            if (existingMembership.Status == MembershipStatus.Pending)
            {
                return Results.Conflict(new { title = "Membership pending", detail = "Your membership request is pending approval." });
            }
            
            // If previously left, allow rejoining
            if (existingMembership.Status == MembershipStatus.Left)
            {
                existingMembership.Status = challenge.Visibility == ChallengeVisibility.Public 
                    ? MembershipStatus.Active 
                    : MembershipStatus.Pending;
                existingMembership.JoinedAt = DateTime.UtcNow;
                existingMembership.ApprovedAt = challenge.Visibility == ChallengeVisibility.Public 
                    ? DateTime.UtcNow 
                    : null;
                existingMembership.LeftAt = null;
                
                await context.SaveChangesAsync();
                
                var updatedMembership = await context.Memberships
                    .Include(m => m.User)
                    .Include(m => m.Challenge)
                    .FirstAsync(m => m.Id == existingMembership.Id);
                
                var response = MapToMembershipDto(updatedMembership);
                return Results.Ok(response);
            }
        }
        
        // Create new membership
        var membership = new Membership
        {
            UserId = userId,
            ChallengeId = request.ChallengeId,
            Status = challenge.Visibility == ChallengeVisibility.Public 
                ? MembershipStatus.Active 
                : MembershipStatus.Pending,
            JoinedAt = DateTime.UtcNow,
            ApprovedAt = challenge.Visibility == ChallengeVisibility.Public 
                ? DateTime.UtcNow 
                : null
        };
        
        context.Memberships.Add(membership);
        await context.SaveChangesAsync();
        
        // Load the membership with related data
        var createdMembership = await context.Memberships
            .Include(m => m.User)
            .Include(m => m.Challenge)
            .FirstAsync(m => m.Id == membership.Id);
        
        var membershipDto = MapToMembershipDto(createdMembership);
        return Results.Created($"/memberships/{membership.Id}", membershipDto);
    }
    
    private static async Task<IResult> LeaveChallengeAsync(
        int id,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var membership = await context.Memberships
            .Include(m => m.User)
            .Include(m => m.Challenge)
            .FirstOrDefaultAsync(m => m.Id == id);
        
        if (membership == null)
        {
            return Results.NotFound();
        }
        
        // Only the member can leave their own membership
        if (membership.UserId != userId)
        {
            return Results.Forbid();
        }
        
        if (membership.Status == MembershipStatus.Left)
        {
            return Results.BadRequest(new { title = "Already left", detail = "You have already left this challenge." });
        }
        
        membership.Status = MembershipStatus.Left;
        membership.LeftAt = DateTime.UtcNow;
        
        await context.SaveChangesAsync();
        
        var response = MapToMembershipDto(membership);
        return Results.Ok(response);
    }
    
    private static async Task<IResult> ApproveMembershipAsync(
        int id,
        ApproveMembershipRequestDto request,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var membership = await context.Memberships
            .Include(m => m.User)
            .Include(m => m.Challenge)
            .FirstOrDefaultAsync(m => m.Id == id);
        
        if (membership == null)
        {
            return Results.NotFound();
        }
        
        // Only the challenge owner can approve memberships
        if (membership.Challenge.OwnerId != userId)
        {
            return Results.Forbid();
        }
        
        if (membership.Status != MembershipStatus.Pending)
        {
            return Results.BadRequest(new { title = "Invalid status", detail = "Only pending memberships can be approved or rejected." });
        }
        
        if (request.Approve)
        {
            membership.Status = MembershipStatus.Active;
            membership.ApprovedAt = DateTime.UtcNow;
        }
        else
        {
            // Reject the membership by removing it
            context.Memberships.Remove(membership);
        }
        
        await context.SaveChangesAsync();
        
        if (request.Approve)
        {
            var response = MapToMembershipDto(membership);
            return Results.Ok(response);
        }
        else
        {
            return Results.NoContent();
        }
    }
    
    private static async Task<IResult> GetChallengeMembersAsync(
        int challengeId,
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var currentUserId = GetCurrentUserId(user);
        
        var challenge = await context.Challenges.FindAsync(challengeId);
        if (challenge == null)
        {
            return Results.NotFound();
        }
        
        // Check if user can access this challenge
        if (challenge.Visibility == ChallengeVisibility.Private)
        {
            if (currentUserId != challenge.OwnerId)
            {
                var userMembership = await context.Memberships
                    .FirstOrDefaultAsync(m => m.UserId == currentUserId && m.ChallengeId == challengeId && m.Status == MembershipStatus.Active);
                
                if (userMembership == null)
                {
                    return Results.NotFound();
                }
            }
        }
        
        var memberships = await context.Memberships
            .Include(m => m.User)
            .Where(m => m.ChallengeId == challengeId && m.Status == MembershipStatus.Active)
            .OrderBy(m => m.JoinedAt)
            .Select(m => new
            {
                Id = m.Id,
                User = new UserDto
                {
                    Id = m.User.Id,
                    DisplayName = m.User.DisplayName,
                    Email = m.User.Email,
                    CreatedAt = m.User.CreatedAt
                },
                JoinedAt = m.JoinedAt,
                ApprovedAt = m.ApprovedAt
            })
            .ToListAsync();
        
        return Results.Ok(memberships);
    }
    
    private static async Task<IResult> GetMyMembershipsAsync(
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var memberships = await context.Memberships
            .Include(m => m.Challenge)
            .Include(m => m.User)
            .Where(m => m.UserId == userId && m.Status != MembershipStatus.Left)
            .OrderByDescending(m => m.JoinedAt)
            .ToListAsync();
        
        var response = memberships.Select(MapToMembershipDto).ToList();
        return Results.Ok(response);
    }
    
    private static int? GetCurrentUserId(ClaimsPrincipal? user)
    {
        if (user == null) return null;
        
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(userIdClaim, out var userId) ? userId : null;
    }
    
    private static MembershipDto MapToMembershipDto(Membership membership)
    {
        return new MembershipDto
        {
            Id = membership.Id,
            UserId = membership.UserId,
            ChallengeId = membership.ChallengeId,
            Status = membership.Status,
            JoinedAt = membership.JoinedAt,
            ApprovedAt = membership.ApprovedAt,
            LeftAt = membership.LeftAt,
            User = new UserDto
            {
                Id = membership.User.Id,
                DisplayName = membership.User.DisplayName,
                Email = membership.User.Email,
                CreatedAt = membership.User.CreatedAt
            },
            ChallengeTitle = membership.Challenge.Title
        };
    }
}