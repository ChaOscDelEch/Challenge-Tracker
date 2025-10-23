using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using System.Net;
using ChallengeTracker.Api.Common;

namespace ChallengeTracker.Api.Api.Middleware;

public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var problemDetails = exception switch
        {
            BusinessException businessEx => CreateBusinessExceptionProblemDetails(httpContext, businessEx),
            _ => CreateGenericProblemDetails(httpContext, exception)
        };

        // Log based on severity
        if (exception is BusinessException)
        {
            _logger.LogWarning(exception, "Business rule violation: {Message}", exception.Message);
        }
        else
        {
            _logger.LogError(exception, "An unexpected error occurred");
        }

        httpContext.Response.StatusCode = problemDetails.Status ?? 500;
        httpContext.Response.ContentType = "application/problem+json";

        await httpContext.Response.WriteAsJsonAsync(problemDetails, cancellationToken);

        return true;
    }

    private static ProblemDetails CreateBusinessExceptionProblemDetails(HttpContext httpContext, BusinessException businessException)
    {
        return new ProblemDetails
        {
            Instance = httpContext.Request.Path,
            Status = businessException.StatusCode,
            Title = GetTitleFromStatusCode(businessException.StatusCode),
            Type = GetTypeFromStatusCode(businessException.StatusCode),
            Detail = businessException.Message,
            Extensions = { ["code"] = businessException.Code }
        };
    }

    private ProblemDetails CreateGenericProblemDetails(HttpContext httpContext, Exception exception)
    {
        var problemDetails = new ProblemDetails
        {
            Instance = httpContext.Request.Path,
            Status = (int)HttpStatusCode.InternalServerError,
            Title = "An error occurred while processing your request",
            Type = "https://datatracker.ietf.org/doc/html/rfc7231#section-6.6.1"
        };

        // Don't expose internal details in production
        if (httpContext.RequestServices.GetService<IWebHostEnvironment>()?.IsDevelopment() == true)
        {
            problemDetails.Detail = exception.Message;
        }
        else
        {
            problemDetails.Detail = "An internal server error occurred.";
        }

        return problemDetails;
    }

    private static string GetTitleFromStatusCode(int statusCode) => statusCode switch
    {
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        409 => "Conflict",
        _ => "An error occurred"
    };

    private static string GetTypeFromStatusCode(int statusCode) => statusCode switch
    {
        400 => "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.1",
        401 => "https://datatracker.ietf.org/doc/html/rfc7235#section-3.1",
        403 => "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.3",
        404 => "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.4",
        409 => "https://datatracker.ietf.org/doc/html/rfc7231#section-6.5.8",
        _ => "https://datatracker.ietf.org/doc/html/rfc7231#section-6.6.1"
    };
}