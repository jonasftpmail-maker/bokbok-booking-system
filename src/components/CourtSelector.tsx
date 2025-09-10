
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Court {
  id: number;
  name: string;
  type: string;
  features: string[];
  price_per_hour: number;
  available: boolean;
}

interface CourtSelectorProps {
  selectedCourt: number | null;
  onCourtSelect: (courtId: number) => void;
}

const CourtSelector = ({ selectedCourt, onCourtSelect }: CourtSelectorProps) => {
  const [courts, setCourts] = useState<Court[]>([]);
  const [courtPrices, setCourtPrices] = useState<{[courtId: number]: number}>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourtsAndPricing = async () => {
      try {
        console.log('Fetching courts...');
        const { data, error } = await supabase
          .from('courts')
          .select('*')
          .order('id');

        console.log('Courts data:', data);
        console.log('Courts error:', error);

        if (error) throw error;
        setCourts(data || []);

        // Fetch current pricing for each court
        if (data) {
          const currentTime = new Date().toTimeString().substring(0, 5); // HH:MM format
          const currentDay = new Date().getDay() === 0 ? 7 : new Date().getDay(); // Convert Sunday from 0 to 7
          
          const pricePromises = data.map(async (court) => {
            const { data: priceData, error: priceError } = await supabase
              .rpc('get_court_price', {
                _court_id: court.id,
                _time: currentTime,
                _day_of_week: currentDay
              });
            
            if (priceError) {
              console.error('Error fetching price for court', court.id, priceError);
              return { courtId: court.id, price: court.price_per_hour };
            }
            
            return { courtId: court.id, price: priceData || court.price_per_hour };
          });

          const prices = await Promise.all(pricePromises);
          const priceMap = prices.reduce((acc, { courtId, price }) => {
            acc[courtId] = price;
            return acc;
          }, {} as {[courtId: number]: number});

          setCourtPrices(priceMap);
        }
      } catch (error) {
        console.error('Error fetching courts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourtsAndPricing();
  }, []);

  if (loading) {
    return <div className="text-center">Loading courts...</div>;
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {courts.map((court) => (
        <Card 
          key={court.id}
          className={`transition-all duration-200 ${
            selectedCourt === court.id 
              ? 'ring-2 ring-green-500 bg-green-50' 
              : court.available 
                ? 'cursor-pointer hover:shadow-md hover:ring-1 hover:ring-gray-300' 
                : 'opacity-50 bg-gray-50 border-dashed'
          }`}
          onClick={() => court.available && onCourtSelect(court.id)}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-lg">{court.name}</h3>
                <Badge 
                  variant={court.type === 'Premium' ? 'default' : 'secondary'}
                  className="text-xs"
                >
                  {court.type}
                </Badge>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg">
                  ฿{((courtPrices[court.id] || court.price_per_hour) / 100).toFixed(2)}
                </p>
                <p className="text-xs text-gray-500">per hour</p>
                {courtPrices[court.id] && courtPrices[court.id] < court.price_per_hour && (
                  <p className="text-xs text-green-600 font-medium">Off-peak price!</p>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              {court.features.map((feature, index) => (
                <div key={index} className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="w-3 h-3 mr-2 text-green-500" />
                  {feature}
                </div>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t">
              {court.available ? (
                <Badge variant="default" className="text-xs">
                  Available
                </Badge>
              ) : (
                <div className="flex items-center gap-2">
                  <Badge variant="destructive" className="text-xs font-medium">
                    🔧 Maintenance
                  </Badge>
                  <span className="text-xs text-gray-500">Temporarily unavailable</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default CourtSelector;
