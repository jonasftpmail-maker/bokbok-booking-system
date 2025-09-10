import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Home, Sun } from 'lucide-react';

interface FastLoadingGridProps {
  openingTime?: number;
  closingTime?: number;
}

// Ultra-fast loading skeleton for immediate display
const FastLoadingGrid = memo(({ 
  openingTime = 7, 
  closingTime = 22 
}: FastLoadingGridProps) => {
  const timeSlots = [];
  for (let hour = openingTime; hour <= closingTime; hour++) {
    timeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
  }

  const courts = [
    { id: 1, name: 'Court 1' },
    { id: 2, name: 'Court 2' },
    { id: 3, name: 'Court 3' },
    { id: 5, name: 'Court 4' },
  ];

  const getCourtIcon = (courtId: number) => {
    return courtId <= 2 ? Home : Sun;
  };

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="flex justify-center mb-3 text-xs text-gray-600 space-x-4">
        <div className="flex items-center">
          <Home className="w-3 h-3 mr-1" />
          <span>Semi-indoor</span>
        </div>
        <div className="flex items-center">
          <Sun className="w-3 h-3 mr-1" />
          <span>Outdoor</span>
        </div>
      </div>

      {/* Desktop Grid View */}
      <div className="hidden md:block">
        {/* Header */}
        <div className="bg-green-700 text-white rounded-t-lg">
          <div className="grid gap-2 p-4" style={{ gridTemplateColumns: `120px repeat(${courts.length}, 1fr)` }}>
            <div className="font-semibold text-center">Time</div>
            {courts.map((court) => {
              const Icon = getCourtIcon(court.id);
              return (
                <div key={court.id} className="font-semibold text-center flex items-center justify-center">
                  <Icon className="w-4 h-4 mr-1" />
                  {court.name}
                </div>
              );
            })}
          </div>
        </div>

        {/* Grid Body with loading skeleton */}
        <div className="bg-white border border-gray-200 rounded-b-lg overflow-hidden">
          {timeSlots.map((timeSlot) => (
            <div 
              key={timeSlot} 
              className="grid gap-2 p-2 border-b border-gray-100 last:border-b-0"
              style={{ gridTemplateColumns: `120px repeat(${courts.length}, 1fr)` }}
            >
              <div className="flex items-center justify-center font-medium text-gray-700 bg-gray-50 rounded px-2 py-3">
                {timeSlot}
              </div>
              {courts.map((court) => (
                <div key={`${court.id}-${timeSlot}`}>
                  <div className="w-full h-12 bg-gray-200 animate-pulse rounded-md"></div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile loading skeleton */}
      <div className="md:hidden">
        <div className="overflow-x-auto">
          <div className="min-w-fit">
            {/* Header */}
            <div className="bg-green-700 text-white rounded-t-lg overflow-hidden">
              <div className="grid gap-0" style={{ gridTemplateColumns: `45px repeat(${courts.length}, minmax(60px, 1fr))` }}>
                <div className="font-semibold text-center py-2 text-xs border-r border-green-600">Time</div>
                {courts.map((court) => {
                  const Icon = getCourtIcon(court.id);
                  const courtNumber = court.name.match(/\d+/)?.[0] || court.id.toString();
                  return (
                    <div key={court.id} className="font-semibold text-center py-2 text-xs border-r border-green-600 last:border-r-0 px-1 flex flex-col items-center justify-center space-y-0.5">
                      <Icon className="w-3 h-3" />
                      <span className="text-[10px] leading-none font-bold">{courtNumber}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grid Body */}
            <div className="bg-white border-l border-r border-gray-200">
              {timeSlots.map((timeSlot) => (
                <div 
                  key={timeSlot} 
                  className="grid gap-0 border-b border-gray-200 last:border-b-0"
                  style={{ gridTemplateColumns: `45px repeat(${courts.length}, minmax(60px, 1fr))` }}
                >
                  <div className="flex items-center justify-center font-medium text-gray-700 bg-gray-50 py-1 text-xs border-r border-gray-200">
                    {timeSlot}
                  </div>
                  {courts.map((court) => (
                    <div key={`${court.id}-${timeSlot}`} className="p-0.5 border-r border-gray-200 last:border-r-0">
                      <div className="w-full h-6 bg-gray-200 animate-pulse rounded"></div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

FastLoadingGrid.displayName = 'FastLoadingGrid';

export default FastLoadingGrid;