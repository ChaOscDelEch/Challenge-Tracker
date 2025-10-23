using Microsoft.AspNetCore.Mvc;

namespace ChallengeTracker.Api.Api.Filters;

public class ValidationFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        // Check for validation errors in the request
        var validationErrors = context.HttpContext.Items
            .Where(kvp => kvp.Key?.ToString() == "ValidationErrors")
            .SelectMany(kvp => (IEnumerable<string>)kvp.Value!)
            .ToList();

        if (validationErrors.Any())
        {
            var problemDetails = new ValidationProblemDetails
            {
                Instance = context.HttpContext.Request.Path,
                Status = 400,
                Title = "One or more validation errors occurred",
                Type = "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.1"
            };

            foreach (var error in validationErrors)
            {
                problemDetails.Errors.Add("ValidationError", new[] { error });
            }

            return Results.Problem(problemDetails);
        }

        return await next(context);
    }
}