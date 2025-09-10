import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// Hook to fetch system settings with caching
export const useSystemSettings = () => {
  return useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .order('setting_key');

      if (error) throw error;
      
      // Convert array to object for easier access
      const settings: Record<string, any> = {};
      data?.forEach(setting => {
        let value: any = setting.setting_value;
        
        // Parse values based on type
        if (setting.setting_type === 'number') {
          value = parseFloat(value);
        } else if (setting.setting_type === 'boolean') {
          value = value.toLowerCase() === 'true';
        }
        
        settings[setting.setting_key] = value;
      });
      
      return settings;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes - settings don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes cache
    refetchOnWindowFocus: false
  });
};

// Hook to update system settings
export const useUpdateSystemSetting = () => {
  const queryClient = useQueryClient();
  
  const updateSetting = async (key: string, value: string | number | boolean) => {
    const stringValue = typeof value === 'boolean' ? value.toString() : value.toString();
    
    const { error } = await supabase
      .from('system_settings')
      .update({ setting_value: stringValue, updated_at: new Date().toISOString() })
      .eq('setting_key', key);

    if (error) throw error;
    
    // Invalidate cache to refetch settings
    queryClient.invalidateQueries({ queryKey: ['system-settings'] });
  };
  
  return { updateSetting };
};

// Helper hook to get specific setting values with defaults
export const useOpenPlaySettings = () => {
  const { data: settings = {} } = useSystemSettings();
  
  return {
    pricePerPlayer: settings.open_play_price_per_player || 120,
    defaultPlayers: settings.open_play_default_players || 4,
    maxPlayers: settings.open_play_max_players || 28,
    enabled: settings.open_play_enabled !== false, // Default to true
  };
};

export const usePOSSettings = () => {
  const { data: settings = {} } = useSystemSettings();
  
  return {
    enabled: settings.pos_booking_enabled !== false, // Default to true
  };
};

export const useStripeSettings = () => {
  const { data: settings = {} } = useSystemSettings();
  
  return {
    enabled: settings.stripe_payments_enabled === true,
    fallbackEnabled: settings.fallback_to_manual_payments !== false,
    cardFee: settings.card_processing_fee || 15,
  };
};