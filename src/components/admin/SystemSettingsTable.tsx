import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface SystemSetting {
  id: string;
  setting_key: string;
  setting_value: string;
  setting_type: string;
  description: string;
}

const SystemSettingsTable = () => {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .order('setting_key');

      if (error) throw error;
      setSettings(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch system settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (settingId: string, newValue: string) => {
    setUpdating(settingId);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({ setting_value: newValue })
        .eq('id', settingId);

      if (error) throw error;

      setSettings(prev => 
        prev.map(setting => 
          setting.id === settingId 
            ? { ...setting, setting_value: newValue }
            : setting
        )
      );

      toast({
        title: "Setting Updated",
        description: "System setting has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update setting",
        variant: "destructive",
      });
    } finally {
      setUpdating(null);
    }
  };

  const formatSettingLabel = (key: string) => {
    return key
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>System Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">Loading settings...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>System Settings</CardTitle>
        <p className="text-sm text-muted-foreground">
          Configure global system parameters for your booking system.
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {settings.map((setting) => (
            <div key={setting.id} className="space-y-2">
              <Label htmlFor={setting.setting_key}>
                {formatSettingLabel(setting.setting_key)}
              </Label>
              {setting.description && (
                <p className="text-xs text-muted-foreground">
                  {setting.description}
                </p>
              )}
              <div className="flex gap-2">
                <Input
                  id={setting.setting_key}
                  type={setting.setting_type === 'number' ? 'number' : 'text'}
                  defaultValue={setting.setting_value}
                  onBlur={(e) => {
                    const newValue = e.target.value;
                    if (newValue !== setting.setting_value) {
                      updateSetting(setting.id, newValue);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const newValue = (e.target as HTMLInputElement).value;
                      if (newValue !== setting.setting_value) {
                        updateSetting(setting.id, newValue);
                      }
                    }
                  }}
                  disabled={updating === setting.id}
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const input = document.getElementById(setting.setting_key) as HTMLInputElement;
                    if (input && input.value !== setting.setting_value) {
                      updateSetting(setting.id, input.value);
                    }
                  }}
                  disabled={updating === setting.id}
                >
                  {updating === setting.id ? 'Updating...' : 'Update'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default SystemSettingsTable;