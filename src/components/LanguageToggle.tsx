import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { ThaiFlag, AmericanFlag } from './Flags';
import { useLanguage, type Language } from '@/contexts/LanguageContext';

const LanguageToggle = () => {
  const { language, setLanguage } = useLanguage();

  const languages = [
    { code: 'en', label: 'ENG', flag: AmericanFlag, name: 'English' },
    { code: 'th', label: 'TH', flag: ThaiFlag, name: 'ไทย' },
  ];

  const currentLanguage = languages.find(lang => lang.code === language);
  const CurrentFlag = currentLanguage?.flag || AmericanFlag;

  const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center space-x-1 sm:space-x-2 rounded-full px-2 sm:px-3 py-1 sm:py-1.5 bg-background border-border hover:bg-accent min-w-0"
          title="Select Language"
        >
          <CurrentFlag />
          <span className="font-medium text-xs sm:text-sm">
            {currentLanguage?.label}
          </span>
          <ChevronDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-20 sm:w-28 bg-background border-border shadow-lg z-50"
        sideOffset={4}
      >
        {languages.map((lang) => {
          const LangFlag = lang.flag;
          const isSelected = lang.code === language;
          
          return (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code as Language)}
              className={`flex items-center space-x-1 sm:space-x-2 px-2 sm:px-3 py-1.5 sm:py-2 cursor-pointer hover:bg-accent focus:bg-accent ${
                isSelected ? 'bg-accent/50' : ''
              }`}
            >
              <LangFlag />
              <span className="font-medium text-xs sm:text-sm">{lang.label}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default LanguageToggle;