import type { FeedFormat, MasteryStatus } from '../types/vocab';

const STATUS_STYLES: Record<MasteryStatus, string> = {
  New: 'bg-[#DDEBF1] text-[#1D4459]',
  Learning: 'bg-[#FBF3DB] text-[#5F4B15]',
  Mastered: 'bg-[#DDEDEA] text-[#1B5343]',
};

export function getStatusBgClass(status: MasteryStatus): string {
  return STATUS_STYLES[status];
}

export function getWordHighlightClass(status: MasteryStatus, isActive: boolean): string {
  if (isActive) {
    return 'bg-[#EAE4F2] text-[#37352F] underline decoration-[#6B4E9B] decoration-2 underline-offset-2';
  }
  switch (status) {
    case 'New':
      return 'bg-[#DDEBF1] text-[#37352F] hover:bg-[#CBE1EB] underline decoration-[#5A8DA6]/60 decoration-dotted underline-offset-2';
    case 'Learning':
      return 'bg-[#FBF3DB] text-[#37352F] hover:bg-[#F5E7BC] underline decoration-[#A68A38]/60 decoration-dotted underline-offset-2';
    case 'Mastered':
      return 'bg-[#DDEDEA] text-[#37352F] hover:bg-[#C9E3DD] underline decoration-[#488B77]/60 decoration-dotted underline-offset-2';
  }
}

export function getFormatLabel(format: FeedFormat): string {
  switch (format) {
    case 'story':
      return 'Short Story';
    case 'news':
      return 'News Snippet';
    case 'lyrics':
      return 'Song Lyrics';
    case 'script':
      return 'Short Video Script';
  }
}

export function getFormatTagStyle(format: FeedFormat): string {
  switch (format) {
    case 'story':
      return 'bg-[#EAE4F2] text-[#472F6E]';
    case 'news':
      return 'bg-[#DDEBF1] text-[#1D4459]';
    case 'lyrics':
      return 'bg-[#FBF3DB] text-[#5F4B15]';
    case 'script':
      return 'bg-[#DDEDEA] text-[#1B5343]';
  }
}

interface StatusTagProps {
  status: MasteryStatus;
  className?: string;
}

export function StatusTag({ status, className = '' }: StatusTagProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 ${STATUS_STYLES[status]} ${className}`}
    >
      {status}
    </span>
  );
}
