import { useState, useMemo } from 'react';

type SortDirection = 'ascending' | 'descending';

export interface SortConfig<T> {
  key: keyof T;
  direction: SortDirection;
}

// A generic sortable table hook
export const useSortableTable = <T,>(
  items: T[],
  initialConfig: SortConfig<T> | null = null
) => {
  const [sortConfig, setSortConfig] = useState<SortConfig<T> | null>(initialConfig);

  const sortedItems = useMemo(() => {
    if (!sortConfig || !items) {
      return items;
    }

    const sortableItems = [...items]; // Create a new array

    sortableItems.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (aValue === undefined || aValue === null) return 1;
      if (bValue === undefined || bValue === null) return -1;

      if (aValue instanceof Date && bValue instanceof Date) {
        return sortConfig.direction === 'ascending'
          ? aValue.getTime() - bValue.getTime()
          : bValue.getTime() - aValue.getTime();
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'ascending' ? aValue - bValue : bValue - aValue;
      }
      
      if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
        // true comes first when ascending
        return sortConfig.direction === 'ascending' ? (aValue === bValue ? 0 : aValue ? -1 : 1) : (aValue === bValue ? 0 : aValue ? 1 : -1);
      }
      
      const aString = String(aValue).toLowerCase();
      const bString = String(bValue).toLowerCase();

      // Date parsing for formats DD.MM.YYYY and YYYY-MM
      const dateRegex = /^\d{2}\.\d{2}\.\d{4}$/; // DD.MM.YYYY
      const monthRegex = /^\d{4}-\d{2}$/; // YYYY-MM

      if (dateRegex.test(aString) && dateRegex.test(bString)) {
        const aDate = new Date(aString.split('.').reverse().join('-'));
        const bDate = new Date(bString.split('.').reverse().join('-'));
        return sortConfig.direction === 'ascending' 
          ? aDate.getTime() - bDate.getTime() 
          : bDate.getTime() - aDate.getTime();
      }

      if (monthRegex.test(aString) && monthRegex.test(bString)) {
         const aDate = new Date(aString);
         const bDate = new Date(bString);
         return sortConfig.direction === 'ascending' 
          ? aDate.getTime() - bDate.getTime() 
          : bDate.getTime() - aDate.getTime();
      }


      // Default string comparison with Hebrew support
      const comparison = aString.localeCompare(bString, 'he');

      return sortConfig.direction === 'ascending' ? comparison : -comparison;
    });

    return sortableItems;
  }, [items, sortConfig]);

  const requestSort = (key: keyof T) => {
    let direction: SortDirection = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  return { items: sortedItems, requestSort, sortConfig };
};
