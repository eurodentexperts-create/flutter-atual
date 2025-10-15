import { useState } from 'react';

interface PaginationState {
  page: number;
  limit: number;
}

interface PaginationResult {
  page: number;
  limit: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  reset: () => void;
}

export function usePagination(initialPage = 1, initialLimit = 20): PaginationResult {
  const [pagination, setPagination] = useState<PaginationState>({
    page: initialPage,
    limit: initialLimit,
  });

  const setPage = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  const setLimit = (limit: number) => {
    setPagination({ page: 1, limit });
  };

  const reset = () => {
    setPagination({ page: initialPage, limit: initialLimit });
  };

  return {
    page: pagination.page,
    limit: pagination.limit,
    setPage,
    setLimit,
    reset,
  };
}
