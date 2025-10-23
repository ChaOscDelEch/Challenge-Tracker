namespace ChallengeTracker.Api.Common;

public class BusinessException : Exception
{
    public string Code { get; }
    public int StatusCode { get; }

    public BusinessException(string code, string message, int statusCode = 400) : base(message)
    {
        Code = code;
        StatusCode = statusCode;
    }
}

public static class BusinessErrors
{
    public static class Auth
    {
        public static BusinessException InvalidCredentials => 
            new("AUTH_INVALID_CREDENTIALS", "Invalid email or password", 401);
        
        public static BusinessException EmailAlreadyExists => 
            new("AUTH_EMAIL_EXISTS", "An account with this email already exists", 409);
        
        public static BusinessException Unauthorized => 
            new("AUTH_UNAUTHORIZED", "You are not authorized to perform this action", 403);
    }

    public static class Challenge
    {
        public static BusinessException NotFound => 
            new("CHALLENGE_NOT_FOUND", "Challenge not found", 404);
        
        public static BusinessException InvalidStatusTransition => 
            new("CHALLENGE_INVALID_STATUS", "Invalid status transition", 400);
        
        public static BusinessException AlreadyStarted => 
            new("CHALLENGE_ALREADY_STARTED", "Cannot modify a challenge that has already started", 400);
        
        public static BusinessException NotOwner => 
            new("CHALLENGE_NOT_OWNER", "Only the challenge owner can perform this action", 403);
    }

    public static class Membership
    {
        public static BusinessException NotFound => 
            new("MEMBERSHIP_NOT_FOUND", "Membership not found", 404);
        
        public static BusinessException AlreadyExists => 
            new("MEMBERSHIP_ALREADY_EXISTS", "You are already a member of this challenge", 409);
        
        public static BusinessException ChallengeNotOpen => 
            new("MEMBERSHIP_CHALLENGE_NOT_OPEN", "This challenge is not accepting new members", 400);
        
        public static BusinessException CannotJoinOwnChallenge => 
            new("MEMBERSHIP_CANNOT_JOIN_OWN", "You cannot join your own challenge", 400);
    }

    public static class Progress
    {
        public static BusinessException NotFound => 
            new("PROGRESS_NOT_FOUND", "Progress entry not found", 404);
        
        public static BusinessException AlreadyLoggedToday => 
            new("PROGRESS_ALREADY_LOGGED", "You have already logged progress for today", 409);
        
        public static BusinessException ChallengeNotActive => 
            new("PROGRESS_CHALLENGE_NOT_ACTIVE", "Progress can only be logged for active challenges", 400);
        
        public static BusinessException EditWindowExpired => 
            new("PROGRESS_EDIT_WINDOW_EXPIRED", "The 24-hour edit window has expired", 400);
        
        public static BusinessException NotOwner => 
            new("PROGRESS_NOT_OWNER", "You can only edit your own progress entries", 403);
    }
}