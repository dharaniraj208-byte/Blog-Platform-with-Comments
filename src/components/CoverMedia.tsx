import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { sanitizeImageUrl } from '../shared/blogLogic';

interface CoverMediaProps {
  src: string;
  alt: string;
  title: string;
  category: string;
  className?: string;
}

export function CoverMedia({ src, alt, title, category, className = '' }: CoverMediaProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageUrl(src);

  if (!safeSrc || failed) {
    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden bg-[#F4F3F0] p-6 text-[#18181B] ${className}`}
        role="img"
        aria-label={alt || title}
      >
        <div className="flex items-center justify-between text-xs tracking-wide text-[#71717A]">
          <span>{category}</span>
          <BookOpen className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
        </div>
        <p className="font-serif text-xl font-medium leading-snug text-[#27272A] line-clamp-3">
          {title}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F4F3F0] ${className}`}>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
    </div>
  );
}
