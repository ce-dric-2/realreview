import React, { useState } from 'react';

interface SearchBarProps {
  onSearch: (keyword: string) => Promise<void>;
  isLoading: boolean;
}

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (keyword.trim().length < 2) {
      setError('Please enter at least 2 characters');
      return;
    }

    try {
      await onSearch(keyword);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'An error occurred during search'
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div className="relative">
        <input
          type="text"
          value={keyword}
          onChange={e => {
            setKeyword(e.target.value);
            setError('');
          }}
          placeholder="검색어를 입력하세요 (예: 무선 헤드폰 MX-5000)"
          disabled={isLoading}
          className="w-full rounded-full border border-neutral-300 bg-neutral-50 px-6 py-4 text-lg text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-neutral-900 px-6 py-2 font-medium text-white transition-colors hover:bg-black disabled:bg-neutral-300"
        >
          {isLoading ? '검색 중...' : '검색'}
        </button>
      </div>
      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
    </form>
  );
}
