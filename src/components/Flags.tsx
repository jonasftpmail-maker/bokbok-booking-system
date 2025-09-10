interface FlagProps {
  className?: string;
}

export const ThaiFlag = ({ className = "w-6 h-4" }: FlagProps) => {
  return (
    <div className={`${className} relative overflow-hidden rounded-full border border-gray-300 shadow-sm`}>
      <div className="w-full h-1/5 bg-red-600"></div>
      <div className="w-full h-1/5 bg-white"></div>
      <div className="w-full h-1/5 bg-blue-600"></div>
      <div className="w-full h-1/5 bg-white"></div>
      <div className="w-full h-1/5 bg-red-600"></div>
    </div>
  );
};

export const AmericanFlag = ({ className = "w-6 h-4" }: FlagProps) => {
  return (
    <div className={`${className} relative overflow-hidden rounded-full border border-gray-300 shadow-sm bg-blue-800`}>
      {/* UK-style flag pattern */}
      <div className="absolute inset-0">
        {/* White diagonal cross */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full">
            <div className="absolute top-0 left-0 w-full h-0.5 bg-white transform rotate-45 origin-left"></div>
            <div className="absolute top-0 right-0 w-full h-0.5 bg-white transform -rotate-45 origin-right"></div>
            <div className="absolute bottom-0 left-0 w-full h-0.5 bg-white transform -rotate-45 origin-left"></div>
            <div className="absolute bottom-0 right-0 w-full h-0.5 bg-white transform rotate-45 origin-right"></div>
          </div>
        </div>
        
        {/* White cross */}
        <div className="absolute left-1/2 top-0 w-1 h-full bg-white transform -translate-x-1/2"></div>
        <div className="absolute top-1/2 left-0 w-full h-1 bg-white transform -translate-y-1/2"></div>
        
        {/* Red cross */}
        <div className="absolute left-1/2 top-0 w-0.5 h-full bg-red-600 transform -translate-x-1/2"></div>
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-red-600 transform -translate-y-1/2"></div>
      </div>
    </div>
  );
};