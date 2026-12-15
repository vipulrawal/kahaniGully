import { useState } from "react";
import { BookOpen } from "lucide-react";
import { getArtwork } from "../data/seedContent";

interface StoryImageProps {
  artworkKey: string;
  title: string;
  animate?: boolean;
  className?: string;
}

export function StoryImage({ artworkKey, title, animate = false, className = "" }: StoryImageProps) {
  const [failed, setFailed] = useState(false);
  const art = getArtwork(artworkKey);

  if (failed) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-indigo-900 via-slate-900 to-amber-900 text-white ${className}`}
      >
        <BookOpen className="w-10 h-10 mb-3 text-amber-300" aria-hidden="true" />
        <p className="font-display font-bold text-lg">{title}</p>
      </div>
    );
  }

  const resolvedSrc = art.src.startsWith("/")
    ? `${import.meta.env.BASE_URL}${art.src.slice(1)}`
    : art.src;

  return (
    <img
      src={resolvedSrc}
      alt={art.alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${animate ? "animate-ken-burns" : ""} ${className}`}
    />
  );
}
