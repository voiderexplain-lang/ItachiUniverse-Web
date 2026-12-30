import React from 'react';

const baseProps = (className = 'w-5 h-5') => ({
  className,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true'
});

export function PaidCoursesIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M12 3 2.5 8l9.5 5 9.5-5L12 3Z" />
      <path d="M6 10.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-5.8" />
      <path d="M20.5 9v5.5" />
      <circle cx="20.5" cy="16" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function EnrolledBatchesIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <rect x="3.5" y="4" width="17" height="16" rx="3" />
      <path d="M8 4v16" />
      <path d="M12 9.5h5" />
      <path d="M12 13.5h3.5" />
      <circle cx="16.5" cy="15.5" r="2.2" fill="currentColor" stroke="none" opacity="0.2" />
    </svg>
  );
}

export function LiveStreamIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none" />
      <path d="M8.5 8.5a5 5 0 0 0 0 7" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M5.6 5.6a9 9 0 0 0 0 12.8" />
      <path d="M18.4 5.6a9 9 0 0 1 0 12.8" />
    </svg>
  );
}

export function TestsQuizIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <rect x="5" y="4" width="14" height="17" rx="2.5" />
      <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
      <path d="m8.5 11.2 1.7 1.7 3.8-3.8" />
      <path d="M8.5 16.5h7" />
    </svg>
  );
}

export function SyllabusIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v18h5.5a2.5 2.5 0 0 0 2.5-2.5v-13Z" />
      <path d="M7 8h2.5" />
      <path d="M14.5 8H17" />
      <path d="M14.5 12H17" />
    </svg>
  );
}

export function NoticeBellIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M18 15.5H6l1.3-2.1a5.5 5.5 0 0 0 .8-2.8V9.5a3.9 3.9 0 0 1 7.8 0v1.1c0 1 .3 2 .8 2.8l1.3 2.1Z" />
      <path d="M10 18.5a2 2 0 0 0 4 0" />
      <circle cx="17.8" cy="6.2" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function StudyMaterialIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M7 3.5h7.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5Z" />
      <path d="M14 3.5V8h4.5" />
      <path d="M9 12.5h6" />
      <path d="M9 16h4.5" />
    </svg>
  );
}

export function VideoPlayIcon({ className = 'w-5 h-5', filled = true }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7.5 5.4a1.2 1.2 0 0 1 1.82-1.03l10.4 6.6a1.2 1.2 0 0 1 0 2.06l-10.4 6.6A1.2 1.2 0 0 1 7.5 18.6V5.4Z" />
    </svg>
  );
}

export function PdfDocIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M6.5 3h7.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4.5A1.5 1.5 0 0 1 6.5 3Z" />
      <path d="M14 3v5h5" />
      <path d="M8.5 13h7" />
      <path d="M8.5 16.5h4.5" />
    </svg>
  );
}

export function DownloadIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M12 4v11" />
      <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

export function FolderIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M3.5 6.5A2 2 0 0 1 5.5 4.5h4.2l2 2.2h6.8a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11Z" />
    </svg>
  );
}

export function SearchIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

export function MenuLinesIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 6.5h16" />
      <path d="M4 12h16" />
      <path d="M4 17.5h12" />
    </svg>
  );
}

export function QualityIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 7h6" />
      <path d="M14 7h6" />
      <circle cx="12" cy="7" r="2" />
      <path d="M4 17h10" />
      <path d="M18 17h2" />
      <circle cx="16" cy="17" r="2" />
    </svg>
  );
}

export function SpeedIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4.5 16a8.5 8.5 0 1 1 15 0" />
      <path d="m12 14 4-4.5" />
      <circle cx="12" cy="14" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function BackArrowIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function SettingsGearIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 .9-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5.9H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z" />
    </svg>
  );
}

export function InstituteBuildingIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M3 20h18" />
      <path d="M5 20V7l7-3.5L19 7v13" />
      <path d="M9.5 11h1" />
      <path d="M13.5 11h1" />
      <path d="M9.5 14.5h1" />
      <path d="M13.5 14.5h1" />
      <path d="M10.5 20v-3h3v3" />
    </svg>
  );
}

export function UserAccountIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="8.2" r="3.5" />
      <path d="M5 19.5c.8-3.4 3.5-5.3 7-5.3s6.2 1.9 7 5.3" />
    </svg>
  );
}

export function CheckmarkIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function HomeIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="m3.5 10.5 8.5-7 8.5 7" />
      <path d="M6 9.5V19a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V9.5" />
      <path d="M10 20.5v-5.5h4v5.5" />
    </svg>
  );
}

export function CloseIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function RefreshIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}

export function PlusIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function LogoutIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="m10 16 4-4-4-4" />
      <path d="M14 12H4" />
    </svg>
  );
}

export function GlobeIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M12 3a13 13 0 0 1 0 18" />
      <path d="M12 3a13 13 0 0 0 0 18" />
    </svg>
  );
}

export function KeyIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <circle cx="8" cy="14" r="4" />
      <path d="m11 11 8.5-8.5" />
      <path d="m16.5 5.5 2.5 2.5" />
      <path d="m14 8 2 2" />
    </svg>
  );
}

export function TrashIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V4.5h5V7" />
      <path d="M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7" />
    </svg>
  );
}

export function SmartphoneIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </svg>
  );
}

export function ExternalLinkIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M14 4h6v6" />
      <path d="M10 14 20 4" />
      <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
    </svg>
  );
}

export function SkipBackIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M4 12a8 8 0 1 0 2.3-5.6" />
      <path d="M4 4v5h5" />
    </svg>
  );
}

export function SkipForwardIcon({ className = 'w-4 h-4' }) {
  return (
    <svg {...baseProps(className)}>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}
