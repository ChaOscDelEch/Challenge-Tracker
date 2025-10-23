// Unsplash API integration for dynamic images
export interface UnsplashImage {
  id: string;
  urls: {
    raw: string;
    full: string;
    regular: string;
    small: string;
    thumb: string;
  };
  alt_description?: string;
  description?: string;
  user: {
    name: string;
    username: string;
  };
  color: string;
}

export interface UnsplashSearchResponse {
  results: UnsplashImage[];
  total: number;
  total_pages: number;
}

// Unsplash API configuration
const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;
const UNSPLASH_BASE_URL = 'https://api.unsplash.com';

// Cache for storing images to avoid repeated API calls
const imageCache = new Map<string, UnsplashImage>();

// Predefined categories with search terms for better image matching
const CHALLENGE_CATEGORIES = {
  fitness: ['fitness', 'workout', 'exercise', 'gym', 'running', 'sports'],
  reading: ['books', 'reading', 'library', 'study', 'learning'],
  health: ['health', 'wellness', 'meditation', 'yoga', 'nutrition'],
  productivity: ['workspace', 'productivity', 'goals', 'success', 'focus'],
  creative: ['art', 'creativity', 'design', 'writing', 'music'],
  outdoor: ['nature', 'hiking', 'adventure', 'landscape', 'outdoor'],
  social: ['people', 'community', 'teamwork', 'friendship', 'collaboration'],
  skill: ['learning', 'education', 'skill', 'growth', 'development'],
  habit: ['routine', 'habit', 'discipline', 'consistency', 'progress'],
  challenge: ['challenge', 'achievement', 'victory', 'success', 'goal']
};

// Extract keywords from challenge title and description
function extractKeywords(title: string, description?: string): string[] {
  const text = `${title} ${description || ''}`.toLowerCase();
  const keywords: string[] = [];
  
  // Check for category matches
  Object.entries(CHALLENGE_CATEGORIES).forEach(([category, terms]) => {
    if (terms.some(term => text.includes(term))) {
      keywords.push(category);
    }
  });
  
  // Add specific keywords from title
  const titleWords = title.toLowerCase().split(/\s+/)
    .filter(word => word.length > 3)
    .slice(0, 3); // Take first 3 meaningful words
  
  keywords.push(...titleWords);
  
  return keywords.length > 0 ? keywords : ['motivation', 'success'];
}

// Get random image from a category
export async function getRandomImageForCategory(category: string): Promise<UnsplashImage | null> {
  if (!UNSPLASH_ACCESS_KEY) {
    console.warn('Unsplash API key not found. Please add VITE_UNSPLASH_ACCESS_KEY to your .env file');
    return null;
  }

  const cacheKey = `random_${category}`;
  
  // Check cache first
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey)!;
  }

  try {
    const searchTerms = CHALLENGE_CATEGORIES[category as keyof typeof CHALLENGE_CATEGORIES] || [category];
    const query = searchTerms[Math.floor(Math.random() * searchTerms.length)];
    
    const response = await fetch(
      `${UNSPLASH_BASE_URL}/photos/random?query=${encodeURIComponent(query)}&orientation=landscape&content_filter=high`,
      {
        headers: {
          'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Unsplash API error: ${response.status}`);
    }

    const image: UnsplashImage = await response.json();
    
    // Cache the image
    imageCache.set(cacheKey, image);
    
    return image;
  } catch (error) {
    console.error('Error fetching random image:', error);
    return null;
  }
}

// Search for images based on challenge content
export async function searchImagesForChallenge(
  title: string, 
  description?: string, 
  count: number = 1
): Promise<UnsplashImage[]> {
  if (!UNSPLASH_ACCESS_KEY) {
    console.warn('Unsplash API key not found');
    return [];
  }

  const keywords = extractKeywords(title, description);
  const query = keywords.slice(0, 2).join(' '); // Use top 2 keywords
  const cacheKey = `search_${query}_${count}`;
  
  // Check cache
  const cached = imageCache.get(cacheKey);
  if (cached) {
    return [cached];
  }

  try {
    const response = await fetch(
      `${UNSPLASH_BASE_URL}/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=landscape&content_filter=high&order_by=relevant`,
      {
        headers: {
          'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Unsplash API error: ${response.status}`);
    }

    const data: UnsplashSearchResponse = await response.json();
    
    // Cache first result
    if (data.results.length > 0) {
      imageCache.set(cacheKey, data.results[0]);
    }
    
    return data.results;
  } catch (error) {
    console.error('Error searching images:', error);
    
    // Fallback to random motivational image
    const fallbackImage = await getRandomImageForCategory('challenge');
    return fallbackImage ? [fallbackImage] : [];
  }
}

// Get optimized image URL with specific dimensions and smart cropping
export function getOptimizedImageUrl(
  image: UnsplashImage, 
  width: number = 800, 
  height: number = 400,
  quality: number = 80,
  crop: 'entropy' | 'attention' | 'center' | 'top' | 'bottom' | 'left' | 'right' = 'entropy'
): string {
  // Use smart cropping based on image content
  return `${image.urls.raw}&w=${width}&h=${height}&fit=crop&crop=${crop}&auto=format&q=${quality}&fm=jpg&dpr=2`;
}

// Generate attribution text for Unsplash images
export function getImageAttribution(image: UnsplashImage): string {
  return `Photo by ${image.user.name} on Unsplash`;
}

// Preload images for better performance
export function preloadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = url;
  });
}

// Clear image cache (useful for development or memory management)
export function clearImageCache(): void {
  imageCache.clear();
}

// Get cache size for debugging
export function getCacheSize(): number {
  return imageCache.size;
}