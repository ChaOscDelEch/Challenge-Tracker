import { getChallengeIcon } from '../../lib/challengeIcons';

interface ChallengeIconProps {
  title: string;
  description?: string;
  size?: number;
  className?: string;
  showBackground?: boolean;
}

export function ChallengeIconSVG({ 
  title, 
  description, 
  size = 24, 
  className = '',
  showBackground = false 
}: ChallengeIconProps) {
  const iconData = getChallengeIcon(title, description);
  
  if (showBackground) {
    return (
      <div className={`inline-flex items-center justify-center rounded-full bg-gradient-to-r ${iconData.gradient} p-2 ${className}`}>
        <svg 
          className="text-white drop-shadow-sm"
          width={size} 
          height={size} 
          viewBox="0 0 24 24" 
          fill="currentColor"
        >
          <path d={iconData.icon} />
        </svg>
      </div>
    );
  }
  
  return (
    <svg 
      className={`${iconData.color} ${className}`}
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="currentColor"
    >
      <path d={iconData.icon} />
    </svg>
  );
}

export default ChallengeIconSVG;