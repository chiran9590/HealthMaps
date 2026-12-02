import React from 'react';

/** HealthMaps mark: contour rings around a green point (a green on a course map). */
export const LogoMark: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#157a63" />
    <ellipse cx="16" cy="16" rx="11" ry="8" fill="none" stroke="#addfcc" strokeOpacity="0.55" strokeWidth="1.4" />
    <ellipse cx="16" cy="16" rx="7" ry="5" fill="none" stroke="#addfcc" strokeOpacity="0.8" strokeWidth="1.4" />
    <circle cx="16" cy="16" r="2.6" fill="#ffffff" />
  </svg>
);

const Logo: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div className="flex items-center gap-2.5">
    <LogoMark />
    <span className={`font-display text-lg font-bold ${dark ? 'text-white' : 'text-ink'}`}>HealthMaps</span>
  </div>
);

export default Logo;
