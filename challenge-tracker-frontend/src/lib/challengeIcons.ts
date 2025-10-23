// Dynamic icons and visual elements for challenges
export interface ChallengeIcon {
  emoji: string;
  icon: string; // SVG path or class
  color: string;
  gradient: string;
}

// Get contextual icon based on challenge content
export function getChallengeIcon(title: string, description?: string): ChallengeIcon {
  const text = `${title} ${description || ''}`.toLowerCase();
  
  // Fitness & Health
  if (text.match(/fitness|workout|exercise|gym|running|sports|muscle|strength|cardio|yoga|pilates/)) {
    return {
      emoji: '💪',
      icon: 'M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14 4.14 5.57 2 7.71 3.43 9.14 2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22 14.86 20.57z',
      color: 'text-orange-600',
      gradient: 'from-amber-400 to-orange-600'
    };
  }
  
  // Reading & Learning
  if (text.match(/read|book|study|learn|education|knowledge|library|page/)) {
    return {
      emoji: '📚',
      icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z',
      color: 'text-orange-700',
      gradient: 'from-yellow-400 to-orange-500'
    };
  }
  
  // Time-based challenges
  if (text.match(/time|hour|minute|daily|weekly|schedule|routine|habit/)) {
    return {
      emoji: '⏳',
      icon: 'M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm0-9V4h-8v3.5l4 4 4-4z',
      color: 'text-amber-600',
      gradient: 'from-amber-400 to-orange-500'
    };
  }
  
  // Villain/Combat/Challenge
  if (text.match(/villain|fight|battle|combat|defeat|hero|warrior|champion|challenge|boss/)) {
    return {
      emoji: '⚔️',
      icon: 'M6.92 2.01L4.04 4.89l1.41 1.41L7.5 4.25 9.54 6.3 8.13 7.71 10.6 10.18 6.42 14.36c-.39.39-.39 1.02 0 1.41l3.54 3.54c.39.39 1.02.39 1.41 0l4.18-4.18 2.47 2.47-1.41 1.41L18.66 21l2.88-2.88L18.75 15.33 17.34 16.74 15.29 14.69 17.7 12.28 15.23 9.81 13.18 11.86 11.13 9.81 13.58 7.36 11.53 5.31 9.48 7.36 7.43 5.31 10.89 1.85 8.84-0.2 6.92 2.01z',
      color: 'text-red-600',
      gradient: 'from-red-400 to-orange-600'
    };
  }
  
  // Health & Wellness
  if (text.match(/health|wellness|meditation|mindful|sleep|nutrition|water|hydration/)) {
    return {
      emoji: '🧘',
      icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
      color: 'text-emerald-600',
      gradient: 'from-emerald-400 to-orange-400'
    };
  }
  
  // Creative & Art
  if (text.match(/creative|art|design|paint|draw|music|write|craft|photo/)) {
    return {
      emoji: '🎨',
      icon: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
      color: 'text-pink-600',
      gradient: 'from-pink-400 to-orange-500'
    };
  }
  
  // Productivity & Work
  if (text.match(/productivity|work|goal|focus|task|project|organize|plan/)) {
    return {
      emoji: '🎯',
      icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z',
      color: 'text-amber-700',
      gradient: 'from-amber-400 to-orange-600'
    };
  }
  
  // Social & Community
  if (text.match(/social|friend|team|community|group|family|network/)) {
    return {
      emoji: '👥',
      icon: 'M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 18v-6h2.5l6 6H4zm16.5-3c.83 0 1.5-.67 1.5-1.5S21.33 12 20.5 12 19 12.67 19 13.5s.67 1.5 1.5 1.5z',
      color: 'text-pink-600',
      gradient: 'from-pink-400 to-orange-400'
    };
  }
  
  // Nature & Outdoor
  if (text.match(/nature|outdoor|hike|walk|garden|environment|tree|plant/)) {
    return {
      emoji: '🌲',
      icon: 'M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66 1.89-.66C9.71 17.17 10 16 10 16s.29 1.17 2.4 5.34l1.89.66 1.89-.66C18.1 16.17 16 10 17 8z',
      color: 'text-emerald-600',
      gradient: 'from-green-400 to-yellow-500'
    };
  }
  
  // Money & Finance
  if (text.match(/money|save|budget|finance|invest|earn|dollar|cost/)) {
    return {
      emoji: '💰',
      icon: 'M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z',
      color: 'text-yellow-600',
      gradient: 'from-yellow-400 to-green-500'
    };
  }
  
  // Technology & Skills
  if (text.match(/tech|code|program|skill|develop|computer|digital|app/)) {
    return {
      emoji: '💻',
      icon: 'M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z',
      color: 'text-blue-600',
      gradient: 'from-blue-400 to-orange-500'
    };
  }
  
  // Default for general challenges
  return {
    emoji: '🚀',
    icon: 'M12 2L13.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 10.91 8.26 12 2z',
    color: 'text-amber-600',
    gradient: 'from-amber-400 to-orange-500'
  };
}