
import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Plus, Edit } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CourtsTableProps {
  courts: any[];
  onUpdate: () => void;
}

const CourtsTable = ({ courts, onUpdate }: CourtsTableProps) => {
  const { toast } = useToast();
  const [editingCourt, setEditingCourt] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    price_per_hour: '',
    features: [] as string[]
  });

  const toggleCourtAvailability = async (courtId: number, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('courts')
        .update({ available: !currentStatus })
        .eq('id', courtId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Court ${!currentStatus ? 'made available' : 'set to maintenance'} successfully`,
      });

      onUpdate();
    } catch (error) {
      console.error('Error updating court:', error);
      toast({
        title: "Error",
        description: "Failed to update court availability",
        variant: "destructive",
      });
    }
  };

  const handleEditCourt = (court: any) => {
    setEditingCourt(court);
    setFormData({
      name: court.name,
      type: court.type,
      price_per_hour: (court.price_per_hour / 100).toString(),
      features: court.features || []
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingCourt) return;

    try {
      const newPriceInCents = Math.round(parseFloat(formData.price_per_hour) * 100);
      const oldPriceInCents = editingCourt.price_per_hour;
      
      // Update the court
      const { error: courtError } = await supabase
        .from('courts')
        .update({
          name: formData.name,
          type: formData.type,
          price_per_hour: newPriceInCents,
          features: formData.features
        })
        .eq('id', editingCourt.id);

      if (courtError) throw courtError;

      // If the price changed, update related pricing rules to maintain discount percentages
      if (newPriceInCents !== oldPriceInCents && oldPriceInCents > 0) {
        // Get all pricing rules for this court
        const { data: pricingRules, error: rulesError } = await supabase
          .from('court_pricing_rules')
          .select('*')
          .eq('court_id', editingCourt.id)
          .eq('active', true);

        if (!rulesError && pricingRules) {
          // Update each pricing rule to maintain the same discount percentage
          for (const rule of pricingRules) {
            // Calculate the original discount percentage
            const originalDiscountPercent = ((oldPriceInCents - rule.price_per_hour) / oldPriceInCents) * 100;
            
            // Calculate the new discounted price to maintain the same percentage
            const newDiscountedPrice = Math.round(newPriceInCents * (1 - originalDiscountPercent / 100));
            
            // Update the pricing rule
            await supabase
              .from('court_pricing_rules')
              .update({ price_per_hour: newDiscountedPrice })
              .eq('id', rule.id);
          }
        }
      }

      toast({
        title: "Success",
        description: "Court and related pricing rules updated successfully",
      });

      setIsEditDialogOpen(false);
      setEditingCourt(null);
      onUpdate();
    } catch (error) {
      console.error('Error updating court:', error);
      toast({
        title: "Error",
        description: "Failed to update court",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Courts Management
          </div>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add Court
          </Button>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Court Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Price/Hour</TableHead>
              <TableHead>Features</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {courts.map((court) => (
              <TableRow key={court.id}>
                <TableCell className="font-medium">{court.name}</TableCell>
                <TableCell>
                  <Badge variant={court.type === 'Premium' ? 'default' : 'secondary'}>
                    {court.type}
                  </Badge>
                </TableCell>
                <TableCell>฿{(court.price_per_hour / 100).toFixed(2)}</TableCell>
                <TableCell>
                  <div className="text-sm text-gray-600">
                    {court.id <= 2 ? 'Indoor' : 'Outdoor'}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={court.available ? 'default' : 'destructive'} className="text-xs">
                    {court.available ? 'Available' : 'Maintenance'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={court.available}
                        onCheckedChange={() => toggleCourtAvailability(court.id, court.available)}
                      />
                      <span className="text-sm font-medium">
                        {court.available ? 'Available' : 'Maintenance'}
                      </span>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleEditCourt(court)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      {/* Edit Court Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Court</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="type" className="text-right">
                Type
              </Label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select court type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Standard">Standard</SelectItem>
                  <SelectItem value="Premium">Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="price" className="text-right">
                Price/Hour (฿)
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={formData.price_per_hour}
                onChange={(e) => setFormData(prev => ({ ...prev, price_per_hour: e.target.value }))}
                className="col-span-3"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default CourtsTable;
