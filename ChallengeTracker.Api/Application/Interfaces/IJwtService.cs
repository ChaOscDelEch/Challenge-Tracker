using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Application.Interfaces;

public interface IJwtService
{
    string GenerateToken(User user);
    int? GetUserIdFromToken(string token);
}