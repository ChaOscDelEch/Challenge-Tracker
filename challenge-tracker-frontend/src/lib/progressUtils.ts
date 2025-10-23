import { ProgressEntry, Challenge, ProgressType } from '../types';

// Helper function to calculate progress from progress entries
export function calculateChallengeProgress(progressEntries: ProgressEntry[] = [], challenge?: Challenge): number {
  const totalLogged = progressEntries.reduce((total, entry) => total + (entry.amount || 0), 0);
  
  // For countdown challenges, return how much progress has been made toward completing the countdown
  if (challenge?.progressType === ProgressType.Countdown && challenge.goalAmount) {
    // For countdown: return remaining amount (goal - logged time)
    // But for progress bar purposes, we want to show how much has been "consumed"
    return totalLogged; // This represents time spent/days completed
  }
  
  // For accumulative challenges (default), return sum of all entries
  return totalLogged;
}

// Helper function to determine if a challenge can show progress
export function canShowProgress(challenge: Challenge): boolean {
  return challenge.goalAmount != null && challenge.goalAmount > 0;
}

// Helper function to format progress with units
export function formatProgress(current: number, goal: number, unit?: string): string {
  const formattedCurrent = current.toLocaleString();
  const formattedGoal = goal.toLocaleString();
  const unitText = unit ? ` ${unit}` : '';
  
  return `${formattedCurrent}${unitText} of ${formattedGoal}${unitText}`;
}

// Helper function to get progress percentage
export function getProgressPercentage(current: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min((current / goal) * 100, 100);
}

// Helper function to check if challenge is completed
export function isChallengeCompleted(current: number, goal: number, progressType?: ProgressType): boolean {
  if (goal <= 0) return false;
  
  if (progressType === ProgressType.Countdown) {
    // For countdown challenges, completed when time spent >= goal
    return current >= goal;
  }
  
  // For accumulative challenges, completed when progress >= goal
  return current >= goal;
}

// Helper function to get remaining amount for countdown challenges
export function getRemainingAmount(progressEntries: ProgressEntry[] = [], goalAmount: number = 0): number {
  const timeSpent = progressEntries.reduce((total, entry) => total + (entry.amount || 0), 0);
  return Math.max(0, goalAmount - timeSpent);
}

// Helper function to format progress display for different challenge types
export function formatProgressDisplay(challenge: Challenge, progressEntries: ProgressEntry[] = []): {
  current: number;
  goal: number;
  displayText: string;
} {
  const timeSpent = progressEntries.reduce((total, entry) => total + (entry.amount || 0), 0);
  const goalAmount = challenge.goalAmount || 0;
  
  if (challenge.progressType === ProgressType.Countdown) {
    const remaining = Math.max(0, goalAmount - timeSpent);
    return {
      current: timeSpent,
      goal: goalAmount,
      displayText: `${timeSpent} spent, ${remaining} remaining of ${goalAmount} ${challenge.progressUnit || ''}`
    };
  }
  
  // Default accumulative
  return {
    current: timeSpent,
    goal: goalAmount,
    displayText: `${timeSpent} of ${goalAmount} ${challenge.progressUnit || ''}`
  };
}