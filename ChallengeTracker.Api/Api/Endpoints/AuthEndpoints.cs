using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ChallengeTracker.Api.Application.Interfaces;
using ChallengeTracker.Api.Dtos;
using ChallengeTracker.Api.Infrastructure.Data;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Api.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder routes)
    {
        var auth = routes.MapGroup("/auth").WithTags("Authentication");
        
        auth.MapPost("/register", RegisterAsync)
            .WithName("Register")
            .WithOpenApi();
            
        auth.MapPost("/login", LoginAsync)
            .WithName("Login")
            .WithOpenApi();
            
        auth.MapGet("/me", GetCurrentUserAsync)
            .RequireAuthorization()
            .WithName("GetCurrentUser")
            .WithOpenApi();
    }
    
    private static async Task<IResult> RegisterAsync(
        RegisterRequestDto request,
        AppDbContext context,
        IJwtService jwtService)
    {
        // Check if user already exists
        if (await context.Users.AnyAsync(u => u.Email == request.Email))
        {
            return Results.Conflict(new { title = "Email already registered", detail = "A user with this email already exists." });
        }
        
        // Create new user
        var user = new User
        {
            DisplayName = request.DisplayName,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            CreatedAt = DateTime.UtcNow
        };
        
        context.Users.Add(user);
        await context.SaveChangesAsync();
        
        // Generate JWT token
        var token = jwtService.GenerateToken(user);
        
        var response = new AuthResponseDto
        {
            Token = token,
            User = new UserDto
            {
                Id = user.Id,
                DisplayName = user.DisplayName,
                Email = user.Email,
                CreatedAt = user.CreatedAt
            }
        };
        
        return Results.Created($"/auth/me", response);
    }
    
    private static async Task<IResult> LoginAsync(
        LoginRequestDto request,
        AppDbContext context,
        IJwtService jwtService)
    {
        // Find user by email
        var user = await context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
        
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Results.Unauthorized();
        }
        
        // Generate JWT token
        var token = jwtService.GenerateToken(user);
        
        var response = new AuthResponseDto
        {
            Token = token,
            User = new UserDto
            {
                Id = user.Id,
                DisplayName = user.DisplayName,
                Email = user.Email,
                CreatedAt = user.CreatedAt
            }
        };
        
        return Results.Ok(response);
    }
    
    private static async Task<IResult> GetCurrentUserAsync(
        ClaimsPrincipal user,
        AppDbContext context)
    {
        var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        
        if (userIdClaim == null || !int.TryParse(userIdClaim, out var userId))
        {
            return Results.Unauthorized();
        }
        
        var currentUser = await context.Users.FindAsync(userId);
        
        if (currentUser == null)
        {
            return Results.Unauthorized();
        }
        
        var userDto = new UserDto
        {
            Id = currentUser.Id,
            DisplayName = currentUser.DisplayName,
            Email = currentUser.Email,
            CreatedAt = currentUser.CreatedAt
        };
        
        return Results.Ok(userDto);
    }
}