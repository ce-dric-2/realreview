import React from 'react';
import { ProductIdentification } from '@/lib/types';

interface ProductConfirmProps {
  keyword: string;
  identification: ProductIdentification;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

export default function ProductConfirm({
  keyword,
  identification,
  onConfirm,
  onCancel,
}: ProductConfirmProps) {
  const { isRecognized, entityType, canonicalName, category, variants, note } =
    identification;

  // Always offer the raw input as an option too, so the user can ignore the
  // suggested variants and search exactly what they typed.
  const options = [...variants];
  if (!options.includes(keyword)) options.push(keyword);

  const typeLabel = entityType || '대상';

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6 mb-8">
      <h2 className="font-rounded text-lg font-semibold text-neutral-900">
        무엇을 찾으세요?
      </h2>
      <p className="text-sm text-neutral-500 mt-1">
        {isRecognized ? (
          <>
            <strong className="text-neutral-900">{canonicalName}</strong>
            {category ? ` · ${category}` : entityType ? ` · ${entityType}` : ''}
            {' '}
            중 정확히 어떤 {typeLabel}의 후기를 찾을지 선택하면 더 정확합니다.
          </>
        ) : (
          <>입력하신 “{keyword}”를 특정하기 어려워요. 그대로 검색할 수 있어요.</>
        )}
      </p>
      {note && <p className="text-xs text-neutral-500 mt-1">💡 {note}</p>}

      <div className="flex flex-wrap gap-2 mt-4">
        {options.map(name => (
          <button
            key={name}
            onClick={() => onConfirm(name)}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
          >
            {name === keyword && !variants.includes(keyword)
              ? `“${name}” 그대로 검색`
              : name}
          </button>
        ))}
      </div>

      <button
        onClick={onCancel}
        className="mt-4 text-xs text-neutral-400 hover:text-neutral-700 underline"
      >
        취소
      </button>
    </div>
  );
}
