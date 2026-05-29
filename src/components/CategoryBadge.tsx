import type { LeadCategory } from '@/types/lead';
import { CATEGORY_LABELS, CATEGORY_COLORS } from '@/types/lead';

export default function CategoryBadge({ category }: { category: LeadCategory }) {
  return (
    <span
      className={`inline-flex rounded-lg border px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[category]}`}
    >
      {CATEGORY_LABELS[category]}
    </span>
  );
}
