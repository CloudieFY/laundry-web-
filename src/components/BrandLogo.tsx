import React from 'react';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showBranches?: boolean;
  showTagline?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
  stacked?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  showBranches = false,
  showTagline = false,
  theme = 'light',
  className = '',
  stacked = true,
}) => {
  const sizeMap = {
    xs: {
      img: 'w-7 h-7',
      title: 'text-xs font-bold leading-tight',
      tagline: 'text-[9px]',
      badge: 'text-[8px] px-1 py-0.2',
    },
    sm: {
      img: 'w-8 h-8',
      title: 'text-sm font-bold leading-tight',
      tagline: 'text-[10px]',
      badge: 'text-[9px] px-1.5 py-0.5',
    },
    md: {
      img: 'w-9 h-9 sm:w-10 sm:h-10',
      title: 'text-sm sm:text-base font-extrabold leading-tight',
      tagline: 'text-[11px]',
      badge: 'text-[10px] px-2 py-0.5',
    },
    lg: {
      img: 'w-11 h-11 sm:w-12 sm:h-12',
      title: 'text-lg sm:text-xl font-extrabold leading-tight',
      tagline: 'text-xs',
      badge: 'text-xs px-2.5 py-1',
    },
    xl: {
      img: 'w-14 h-14 sm:w-16 sm:h-16',
      title: 'text-2xl sm:text-3xl font-extrabold leading-tight',
      tagline: 'text-sm',
      badge: 'text-xs px-3 py-1',
    },
  };

  const currentSize = sizeMap[size];

  return (
    <div className={`flex items-center space-x-2.5 select-none ${className}`}>
      {/* Brand Washing Machine Icon Frame */}
      <div
        className={`relative ${currentSize.img} rounded-xl overflow-hidden bg-white shadow-2xs border border-slate-200/90 flex items-center justify-center p-1 transition-all duration-300 group-hover:scale-105 shrink-0`}
      >
        <img
          src="/logo-icon.png"
          alt="The Laundry Lounge Logo"
          className="w-full h-full object-contain"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/logo-icon.jpg';
          }}
        />
      </div>

      {showText && (
        <div className="flex flex-col justify-center min-w-0 shrink-0">
          {stacked ? (
            <div className={`flex flex-col leading-[1.05] tracking-tight ${
              theme === 'dark' ? 'text-white' : 'text-[#071B3A]'
            }`}>
              <span className={`${currentSize.title} font-extrabold tracking-tight`}>
                The Laundry
              </span>
              <span className={`${currentSize.title} font-extrabold tracking-tight flex items-center`}>
                Lounge<span className="text-[10px] font-semibold align-top ml-0.5">®</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 leading-none whitespace-nowrap">
              <span
                className={`${currentSize.title} tracking-tight shrink-0 ${
                  theme === 'dark' ? 'text-white' : 'text-[#071B3A]'
                }`}
              >
                The Laundry Lounge<span className="text-[10px] font-semibold align-top ml-0.5">®</span>
              </span>
            </div>
          )}

          {showTagline && (
            <p
              className={`${currentSize.tagline} ${
                theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
              } font-medium mt-0.5 hidden md:flex items-center space-x-1.5 whitespace-nowrap`}
            >
              <span className="text-[#1677D2] font-semibold">Rewa (M.P.)</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
};
