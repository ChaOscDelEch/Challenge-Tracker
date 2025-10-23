import { useState, useEffect } from 'react';
import { searchImagesForChallenge, getOptimizedImageUrl, getImageAttribution, type UnsplashImage } from '../../lib/unsplash';
import { getChallengeIcon } from '../../lib/challengeIcons';
import ChallengeIconSVG from './ChallengeIconSVG';

interface ChallengeImageProps {
  title: string;
  description?: string;
  className?: string;
  width?: number;
  height?: number;
  showAttribution?: boolean;
  fallbackGradient?: string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'scale-down' | 'none';
  showOverlay?: boolean;
}

export function ChallengeImage({ 
  title, 
  description, 
  className = '',
  width = 800,
  height = 400,
  showAttribution = true,
  fallbackGradient = 'from-blue-500 to-purple-600',
  objectFit = 'cover',
  showOverlay = true
}: ChallengeImageProps) {
  const [image, setImage] = useState<UnsplashImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchImage = async () => {
      try {
        setLoading(true);
        setError(false);
        
        const images = await searchImagesForChallenge(title, description, 1);
        
        if (isMounted) {
          if (images.length > 0) {
            setImage(images[0]);
          } else {
            setError(true);
          }
        }
      } catch (err) {
        console.error('Error loading challenge image:', err);
        if (isMounted) {
          setError(true);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchImage();

    return () => {
      isMounted = false;
    };
  }, [title, description]);

  // Loading state
  if (loading) {
    return (
      <div className={`bg-gradient-to-r ${fallbackGradient} animate-pulse flex items-center justify-center ${className}`}>
        <div className="text-white/70 text-center">
          <svg className="w-12 h-12 mx-auto mb-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm font-medium">Loading image...</p>
        </div>
      </div>
    );
  }

  // Error state or no image - show gradient with contextual icon
  if (error || !image) {
    const iconData = getChallengeIcon(title, description);
    
    return (
      <div className={`bg-gradient-to-br ${iconData.gradient} flex items-center justify-center relative overflow-hidden ${className}`}>
        {/* Pattern overlay for texture */}
        <div className="absolute inset-0 opacity-10">
          <div className="w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='7' cy='7' r='7'/%3E%3Ccircle cx='53' cy='7' r='7'/%3E%3Ccircle cx='30' cy='30' r='7'/%3E%3Ccircle cx='7' cy='53' r='7'/%3E%3Ccircle cx='53' cy='53' r='7'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: '60px 60px'
          }} />
        </div>
        
        <div className="text-white text-center z-10 px-4">
          {/* Dynamic contextual icon */}
          <div className="text-6xl mb-4 drop-shadow-lg">
            <ChallengeIconSVG 
              title={title} 
              description={description} 
              size={64} 
              className="text-white drop-shadow-lg mx-auto"
            />
          </div>
          <h3 className="font-bold text-xl mb-2 drop-shadow-lg">{title}</h3>
          {description && (
            <p className="text-white/90 text-sm max-w-md mx-auto drop-shadow line-clamp-3">{description}</p>
          )}
        </div>
      </div>
    );
  }

  // Success state with image
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Image with better aspect ratio handling */}
      <div className="w-full h-full relative">
        <img
          src={getOptimizedImageUrl(image, width, height, 85)}
          alt={image.alt_description || title}
          className={`w-full h-full transition-transform duration-300 hover:scale-105 ${
            objectFit === 'contain' ? 'object-contain' : 
            objectFit === 'cover' ? 'object-cover' : 
            objectFit === 'fill' ? 'object-fill' : 
            objectFit === 'scale-down' ? 'object-scale-down' : 'object-none'
          }`}
          style={{ 
            objectPosition: 'center',
            backgroundColor: image.color || '#f3f4f6'
          }}
          loading="lazy"
          onError={() => setError(true)}
        />
      </div>
      
      {/* Gradient overlay for text readability */}
      {showOverlay && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
      )}
      
      {/* Challenge title overlay */}
      {showOverlay && (
        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
          <div className="flex items-center gap-2 mb-2">
            <ChallengeIconSVG 
              title={title} 
              description={description} 
              size={20} 
              className="text-white drop-shadow-lg"
            />
            <h3 className="font-bold text-lg drop-shadow-lg line-clamp-1">{title}</h3>
          </div>
          {description && (
            <p className="text-white/90 text-sm drop-shadow line-clamp-2">{description}</p>
          )}
        </div>
      )}
      
      {/* Attribution */}
      {showAttribution && (
        <div className="absolute top-2 right-2 bg-black/30 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
          {getImageAttribution(image)}
        </div>
      )}
    </div>
  );
}

export default ChallengeImage;