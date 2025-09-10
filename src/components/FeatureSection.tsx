import { memo } from 'react';
import { Clock, Mail } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

// Memoized features section to prevent unnecessary re-renders
const FeatureSection = memo(() => {
  const { t } = useLanguage();

  return (
    <section className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h3 className="text-3xl font-bold text-center mb-12">{t('features.title')}</h3>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-green-600" />
            </div>
            <h4 className="text-xl font-semibold mb-2">{t('features.easyBooking.title')}</h4>
            <p className="text-gray-600">{t('features.easyBooking.description')}</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-purple-600" />
            </div>
            <h4 className="text-xl font-semibold mb-2">{t('features.instantConfirmation.title')}</h4>
            <p className="text-gray-600">{t('features.instantConfirmation.description')}</p>
          </div>
        </div>
      </div>
    </section>
  );
});

FeatureSection.displayName = 'FeatureSection';

export default FeatureSection;