import React from 'react';

interface CommunityFilterProps {
  selectedCommunities: string[];
  onToggle: (community: string) => void;
}

const AVAILABLE_COMMUNITIES = [
  { id: 'dcinside', label: 'DC Inside', icon: '💬' },
  { id: 'clien', label: '클리앙', icon: '🟩' },
];

export default function CommunityFilter({
  selectedCommunities,
  onToggle,
}: CommunityFilterProps) {
  return (
    <div className="flex flex-wrap gap-2 items-center">
      <span className="text-sm font-medium text-neutral-500">커뮤니티:</span>
      {AVAILABLE_COMMUNITIES.map(community => (
        <button
          key={community.id}
          onClick={() => onToggle(community.id)}
          className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            selectedCommunities.includes(community.id)
              ? 'bg-neutral-900 text-white'
              : 'border border-neutral-300 bg-white text-neutral-600 hover:border-neutral-400'
          }`}
        >
          {community.icon} {community.label}
        </button>
      ))}
    </div>
  );
}
