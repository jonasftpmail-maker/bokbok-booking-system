import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, RefreshCw, FileText } from 'lucide-react';

interface StripeErrorDialogProps {
  isOpen: boolean;
  error: string;
  onRetry: () => void;
  onUseManual: () => void;
  onCancel: () => void;
  retrying?: boolean;
}

export const StripeErrorDialog: React.FC<StripeErrorDialogProps> = ({
  isOpen,
  error,
  onRetry,
  onUseManual,
  onCancel,
  retrying = false,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onCancel}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertCircle className="h-5 w-5 text-orange-600" />
            <span>Payment Issue</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error || 'Online payment is currently unavailable'}
            </AlertDescription>
          </Alert>

          <div className="flex flex-col space-y-3">
            <Button
              onClick={onRetry}
              disabled={retrying}
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
              <span>{retrying ? 'Retrying...' : 'Try Online Payment Again'}</span>
            </Button>
            
            <Button
              onClick={onUseManual}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <FileText className="h-4 w-4" />
              <span>Use Manual Payment Instead</span>
            </Button>
            
            <Button
              onClick={onCancel}
              variant="ghost"
            >
              Cancel Booking
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};