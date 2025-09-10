import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Calendar, AlertTriangle } from 'lucide-react';

interface CrossDateBookingWarningProps {
  selectedDates: Date[];
}

const CrossDateBookingWarning: React.FC<CrossDateBookingWarningProps> = ({ selectedDates }) => {
  if (selectedDates.length <= 1) return null;

  return (
    <Alert className="bg-amber-50 border-amber-200 text-amber-800">
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription className="flex items-center gap-2">
        <Calendar className="h-4 w-4" />
        <div>
          <strong>Cross-date selection detected!</strong>
          <p className="text-sm mt-1">
            You've selected slots from {selectedDates.length} different dates. 
            Each date will require a separate booking and payment transaction.
            Please select slots from the same date for a single booking.
          </p>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default CrossDateBookingWarning;