import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader, Tag, Check, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface DiscountCodeInputProps {
  originalAmount: number;
  onDiscountApplied: (discountCode: string, discountAmount: number, finalAmount: number) => void;
  onDiscountRemoved: () => void;
  appliedDiscount?: {
    code: string;
    amount: number;
  } | null;
}

const DiscountCodeInput = ({ 
  originalAmount, 
  onDiscountApplied, 
  onDiscountRemoved,
  appliedDiscount 
}: DiscountCodeInputProps) => {
  const [code, setCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const { toast } = useToast();

  const validateDiscountCode = async () => {
    if (!code.trim()) return;

    setIsValidating(true);

    try {
      // Fetch discount code from database
      const { data: discountData, error } = await supabase
        .from('discount_codes')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('active', true)
        .single();

      if (error || !discountData) {
        toast({
          title: "Invalid Code",
          description: "Discount code not found or expired.",
          variant: "destructive",
        });
        return;
      }

      // Check if code is still valid
      const now = new Date();
      if (discountData.valid_until && new Date(discountData.valid_until) < now) {
        toast({
          title: "Expired Code",
          description: "This discount code has expired.",
          variant: "destructive",
        });
        return;
      }

      // Check if code has reached max uses
      if (discountData.max_uses && discountData.current_uses >= discountData.max_uses) {
        toast({
          title: "Code Limit Reached",
          description: "This discount code has reached its usage limit.",
          variant: "destructive",
        });
        return;
      }

      // Check minimum amount requirement
      if (discountData.min_amount && originalAmount < discountData.min_amount * 100) {
        toast({
          title: "Minimum Amount Required",
          description: `Minimum booking amount of ฿${discountData.min_amount} required for this discount.`,
          variant: "destructive",
        });
        return;
      }

      // Calculate discount amount
      let discountAmount = 0;
      if (discountData.discount_type === 'percentage') {
        discountAmount = Math.round((originalAmount * discountData.discount_value) / 100);
      } else {
        discountAmount = Math.round(discountData.discount_value * 100); // Convert to cents
      }

      // Ensure discount doesn't exceed original amount
      discountAmount = Math.min(discountAmount, originalAmount);
      const finalAmount = originalAmount - discountAmount;

      onDiscountApplied(discountData.code, discountAmount, finalAmount);
      
      toast({
        title: "Discount Applied!",
        description: `${discountData.description} - Save ฿${(discountAmount / 100).toFixed(2)}`,
      });

      setCode('');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to validate discount code. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsValidating(false);
    }
  };

  const removeDiscount = () => {
    onDiscountRemoved();
    toast({
      title: "Discount Removed",
      description: "Discount code has been removed from your booking.",
    });
  };

  if (appliedDiscount) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Tag className="w-4 h-4 text-green-600" />
            <div>
              <p className="font-medium text-green-800">Discount Applied</p>
              <p className="text-sm text-green-600">
                Code: {appliedDiscount.code} • Save ฿{(appliedDiscount.amount / 100).toFixed(2)}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={removeDiscount}
            className="text-green-600 hover:text-green-800"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="discount-code">Discount Code (Optional)</Label>
      <div className="flex space-x-2">
        <Input
          id="discount-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter discount code"
          className="flex-1"
          disabled={isValidating}
        />
        <Button
          type="button"
          variant="outline"
          onClick={validateDiscountCode}
          disabled={!code.trim() || isValidating}
          className="shrink-0"
        >
          {isValidating ? (
            <Loader className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Check className="w-4 h-4 mr-1" />
              Apply
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default DiscountCodeInput;