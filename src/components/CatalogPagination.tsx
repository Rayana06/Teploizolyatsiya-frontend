import { Pagination } from 'react-bootstrap'

interface Props {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function CatalogPagination({ currentPage, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null
  const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4))
  const end = Math.min(totalPages, start + 4)
  return (
    <Pagination className="catalog-pagination justify-content-center mt-4" aria-label="Страницы каталога">
      <Pagination.First aria-label="Первая страница" disabled={currentPage === 1} onClick={() => onPageChange(1)} />
      <Pagination.Prev aria-label="Предыдущая страница" disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)} />
      {Array.from({ length: end - start + 1 }, (_, index) => start + index).map((page) => (
        <Pagination.Item key={page} active={page === currentPage} onClick={() => onPageChange(page)}>{page}</Pagination.Item>
      ))}
      <Pagination.Next aria-label="Следующая страница" disabled={currentPage === totalPages} onClick={() => onPageChange(currentPage + 1)} />
      <Pagination.Last aria-label="Последняя страница" disabled={currentPage === totalPages} onClick={() => onPageChange(totalPages)} />
    </Pagination>
  )
}
