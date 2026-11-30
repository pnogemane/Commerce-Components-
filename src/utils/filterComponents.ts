import type { BackendComponentSummary } from '@/src/types/commerce';

export function filterComponents(
  components: BackendComponentSummary[],
  searchQuery: string,
  selectedCategory: string,
): BackendComponentSummary[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return components.filter((component) => {
    const matchesCategory =
      selectedCategory === 'All' || component.category === selectedCategory;

    if (!matchesCategory) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    return (
      component.name.toLowerCase().includes(normalizedQuery) ||
      component.slug.toLowerCase().includes(normalizedQuery) ||
      component.category.toLowerCase().includes(normalizedQuery) ||
      component.id.toLowerCase().includes(normalizedQuery) ||
      (component.description ?? '').toLowerCase().includes(normalizedQuery)
    );
  });
}
