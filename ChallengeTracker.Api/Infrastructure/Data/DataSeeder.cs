using ChallengeTracker.Api.Infrastructure.Data;
using ChallengeTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ChallengeTracker.Api.Infrastructure.Data;

public static class DataSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        
        // Ensure database is created and migrated
        await context.Database.MigrateAsync();
        
        // Check if data already exists
        if (await context.Users.AnyAsync())
        {
            return; // Database already seeded
        }
        
        // Create sample users
        var user1 = new User
        {
            DisplayName = "John Doe",
            Email = "john@example.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("password123")
        };
        
        var user2 = new User
        {
            DisplayName = "Jane Smith",
            Email = "jane@example.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("password123")
        };
        
        context.Users.AddRange(user1, user2);
        await context.SaveChangesAsync();
        
        // Create a sample public challenge
        var challenge = new Challenge
        {
            Title = "Daily Reading Challenge",
            Description = "Read at least 30 minutes every day for better mental health and knowledge!",
            Status = ChallengeStatus.Open,
            Visibility = ChallengeVisibility.Public,
            OwnerId = user1.Id,
            CreatedAt = DateTime.UtcNow
        };
        
        context.Challenges.Add(challenge);
        await context.SaveChangesAsync();
        
        // Create a sample membership
        var membership = new Membership
        {
            UserId = user2.Id,
            ChallengeId = challenge.Id,
            Status = MembershipStatus.Active,
            JoinedAt = DateTime.UtcNow,
            ApprovedAt = DateTime.UtcNow
        };
        
        context.Memberships.Add(membership);
        await context.SaveChangesAsync();
        
        // Add some sample progress entries
        var progressEntries = new[]
        {
            new ProgressEntry
            {
                UserId = user2.Id,
                ChallengeId = challenge.Id,
                Amount = 35,
                Note = "Read 'The Clean Coder' - great insights on software craftsmanship",
                LoggedAt = DateTime.UtcNow.Date.AddDays(-2),
                CreatedAt = DateTime.UtcNow.AddDays(-2)
            },
            new ProgressEntry
            {
                UserId = user2.Id,
                ChallengeId = challenge.Id,
                Amount = 45,
                Note = "Continued with technical articles on microservices",
                LoggedAt = DateTime.UtcNow.Date.AddDays(-1),
                CreatedAt = DateTime.UtcNow.AddDays(-1)
            }
        };
        
        context.ProgressEntries.AddRange(progressEntries);
        await context.SaveChangesAsync();
    }
}