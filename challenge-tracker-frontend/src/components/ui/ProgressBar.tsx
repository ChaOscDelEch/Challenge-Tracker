import { cn } from '../../lib/utils';
import { Challenge } from '../../types';
import { calculateChallengeProgress, formatProgressDisplay } from '../../lib/progressUtils';

interface ProgressBarProps {
  // Legacy props for backward compatibility
  current?: number;
  goal?: number;
  unit?: string;
  // New props for challenge-aware progress
  challenge?: Challenge;
  className?: string;
  showPercentage?: boolean;
  showNumbers?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'danger';
}

export function ProgressBar({ 
  current: legacyCurrent, 
  goal: legacyGoal, 
  unit = '',
  challenge,
  className,
  showPercentage = true,
  showNumbers = false,
  size = 'md',
  color = 'primary'
}: ProgressBarProps) {
  // Use challenge data if available, otherwise fall back to legacy props
  let current: number;
  let goal: number;
  
  if (challenge) {
    current = calculateChallengeProgress(challenge.progressEntries || [], challenge);
    goal = challenge.goalAmount || 0;
  } else {
    current = legacyCurrent || 0;
    goal = legacyGoal || 0;
  }
  
  const percentage = goal > 0 ? Math.min((current / goal) * 100, 100) : 0;
  const isCompleted = current >= goal && goal > 0;
  
  const sizeClasses = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4'
  };
  
  const colorClasses = {
    primary: {
      bg: 'bg-primary-200',
      fill: isCompleted ? 'bg-success-500' : 'bg-primary-500',
      text: isCompleted ? 'text-success-600' : 'text-primary-600'
    },
    success: {
      bg: 'bg-success-200',
      fill: 'bg-success-500',
      text: 'text-success-600'
    },
    warning: {
      bg: 'bg-warning-200',
      fill: 'bg-warning-500',
      text: 'text-warning-600'
    },
    danger: {
      bg: 'bg-danger-200',
      fill: 'bg-danger-500',
      text: 'text-danger-600'
    }
  };

  const colors = colorClasses[color];

  return (
    <div className={cn('w-full', className)}>
      {/* Progress Info */}
      {(showPercentage || showNumbers) && (
        <div className="flex justify-between items-center mb-1">
          {showNumbers && (
            <span className={cn('text-sm font-medium', colors.text)}>
              {challenge 
                ? formatProgressDisplay(challenge, challenge.progressEntries || []).displayText
                : `${current.toLocaleString()} ${unit && `${unit} `}of ${goal.toLocaleString()} ${unit}`
              }
            </span>
          )}
          {showPercentage && (
            <span className={cn('text-sm font-medium', colors.text)}>
              {percentage.toFixed(0)}%
            </span>
          )}
        </div>
      )}
      
      {/* Progress Bar */}
      <div className={cn(
        'w-full rounded-full overflow-hidden',
        colors.bg,
        sizeClasses[size]
      )}>
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300 ease-out',
            colors.fill
          )}
          style={{ width: `${percentage}%` }}
        >
          {/* Shimmer effect for active progress */}
          {!isCompleted && percentage > 0 && (
            <div className="h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
          )}
        </div>
      </div>
      
      {/* Completion indicator */}
      {isCompleted && (
        <div className="flex items-center mt-1">
          <svg className="w-4 h-4 text-success-500 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="text-xs text-success-600 font-medium">Goal achieved!</span>
        </div>
      )}
    </div>
  );
}

export default ProgressBar;