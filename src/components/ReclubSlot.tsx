import { memo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExternalLink } from 'lucide-react';
import reclubLogo from '@/assets/reclub-logo.png';

interface ReclubSlotProps {
  reclubUrl: string;
  playerCount?: number;
  timeSlot?: string;
  courtName?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ReclubSlot = memo(({
  reclubUrl,
  playerCount,
  timeSlot,
  courtName,
  className = '',
  size = 'md'
}: ReclubSlotProps) => {
  const handleClick = useCallback(() => {
    window.open(reclubUrl, '_blank', 'noopener,noreferrer');
  }, [reclubUrl]);

  const sizeClasses = {
    sm: 'h-6 text-xs px-2',
    md: 'h-12 text-sm px-4',
    lg: 'h-16 text-base px-6'
  };

  const logoSizes = {
    sm: 'w-4 h-2',
    md: 'w-6 h-3',
    lg: 'w-8 h-4'
  };

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      className={`
        ${sizeClasses[size]} 
        bg-gradient-to-r from-blue-500 to-purple-600 
        hover:from-blue-600 hover:to-purple-700 
        text-white border-0 
        transition-all duration-300 
        hover:scale-105 hover:shadow-lg
        flex items-center justify-center gap-2
        relative overflow-hidden
        ${className}
      `}
    >
      {/* Background pattern for visual appeal */}
      <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity duration-300" />
      
      {/* Reclub logo */}
      <img 
        src={reclubLogo} 
        alt="Reclub" 
        className={`${logoSizes[size]} object-contain filter brightness-0 invert`}
      />
      
      {/* Content based on available space */}
      {size !== 'sm' && (
        <div className="flex flex-col items-center leading-tight">
          <span className="font-semibold">Open Play</span>
          {playerCount && (
            <span className={`${size === 'md' ? 'text-xs' : 'text-sm'} opacity-90`}>
              {playerCount} players
            </span>
          )}
        </div>
      )}
      
      {/* External link indicator */}
      <ExternalLink className={`${size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} opacity-75`} />
      
      {/* Hover tooltip content */}
      <div className="sr-only">
        Sign up via Reclub for {courtName} at {timeSlot}
      </div>
    </Button>
  );
});

ReclubSlot.displayName = 'ReclubSlot';

export default ReclubSlot;