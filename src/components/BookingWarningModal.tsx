import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, CheckCircle, Upload, Mail } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface BookingWarningModalProps {
  isOpen: boolean;
  onContinue: () => void;
  onCancel: () => void;
}

const BookingWarningModal: React.FC<BookingWarningModalProps> = ({
  isOpen,
  onContinue,
  onCancel,
}) => {
  const { t } = useLanguage();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-xl max-h-[95vh] overflow-y-auto bg-white border-2 border-red-400 shadow-2xl">
        <DialogHeader className="text-center space-y-4 bg-gradient-to-br from-red-500 to-red-600 -m-6 mb-4 p-6 rounded-t-lg">
          <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center animate-pulse shadow-lg">
            <AlertTriangle className="h-10 w-10 text-red-500" />
          </div>
          <DialogTitle className="text-2xl font-bold text-white leading-tight drop-shadow-lg text-center">
            {t('bookingWarning.title')}
          </DialogTitle>
          <DialogDescription className="text-center space-y-4">
            <div className="bg-white/90 backdrop-blur-sm rounded-lg p-5 border-2 border-red-500 space-y-4">
              <p className="text-base text-gray-800 font-semibold leading-relaxed">
                {t('bookingWarning.compactDescription')}
              </p>
              
              <div className="p-4 bg-red-50 rounded-lg border-2 border-red-300">
                <div className="space-y-2">
                  <p className="text-red-800 font-bold text-sm">
                    {t('bookingWarning.warningTitle')}
                  </p>
                  <p className="text-red-700 text-sm leading-relaxed">
                    {t('bookingWarning.warningMessage')}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-gray-100 rounded-lg border border-gray-300">
                <p className="text-gray-700 font-medium text-sm text-center">
                  {t('bookingWarning.disclaimer')}
                </p>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>
        
        <DialogFooter className="flex-col sm:flex-row gap-3 pt-4">
          <Button 
            variant="outline" 
            onClick={onCancel}
            className="order-2 sm:order-1 text-base py-4 px-6 border-2 border-gray-300 hover:bg-gray-100"
            size="lg"
          >
            {t('bookingWarning.cancel')}
          </Button>
          <Button 
            onClick={onContinue}
            className="order-1 sm:order-2 text-base py-4 px-6 bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg transform hover:scale-105 transition-all duration-200"
            size="lg"
          >
            ✓ {t('bookingWarning.continue')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BookingWarningModal;