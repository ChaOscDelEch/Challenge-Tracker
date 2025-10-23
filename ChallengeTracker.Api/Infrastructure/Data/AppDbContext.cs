using Microsoft.EntityFrameworkCore;
using ChallengeTracker.Api.Models;

namespace ChallengeTracker.Api.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }
    
    public DbSet<User> Users { get; set; }
    public DbSet<Challenge> Challenges { get; set; }
    public DbSet<Membership> Memberships { get; set; }
    public DbSet<ProgressEntry> ProgressEntries { get; set; }
    
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        
        // User configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Email).IsUnique();
            entity.Property(e => e.DisplayName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Email).IsRequired().HasMaxLength(255);
            entity.Property(e => e.PasswordHash).IsRequired();
        });
        
        // Challenge configuration
        modelBuilder.Entity<Challenge>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Title).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Description).HasMaxLength(1000);
            entity.Property(e => e.Status).HasConversion<string>();
            entity.Property(e => e.Visibility).HasConversion<string>();
            
            // Challenge -> Owner relationship
            entity.HasOne(e => e.Owner)
                  .WithMany(u => u.OwnedChallenges)
                  .HasForeignKey(e => e.OwnerId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
        
        // Membership configuration
        modelBuilder.Entity<Membership>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Status).HasConversion<string>();
            
            // Composite index to ensure one membership per user per challenge
            entity.HasIndex(e => new { e.UserId, e.ChallengeId }).IsUnique();
            
            // Membership -> User relationship
            entity.HasOne(e => e.User)
                  .WithMany(u => u.Memberships)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
            
            // Membership -> Challenge relationship
            entity.HasOne(e => e.Challenge)
                  .WithMany(c => c.Memberships)
                  .HasForeignKey(e => e.ChallengeId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
        
        // ProgressEntry configuration
        modelBuilder.Entity<ProgressEntry>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Amount).HasPrecision(10, 2);
            entity.Property(e => e.Note).HasMaxLength(500);
            
            // Composite index to ensure one entry per user per challenge per day
            entity.HasIndex(e => new { e.UserId, e.ChallengeId, e.LoggedAt })
                  .IsUnique()
                  .HasDatabaseName("IX_ProgressEntry_User_Challenge_Day");
            
            // ProgressEntry -> User relationship
            entity.HasOne(e => e.User)
                  .WithMany(u => u.ProgressEntries)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
            
            // ProgressEntry -> Challenge relationship
            entity.HasOne(e => e.Challenge)
                  .WithMany(c => c.ProgressEntries)
                  .HasForeignKey(e => e.ChallengeId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }
}