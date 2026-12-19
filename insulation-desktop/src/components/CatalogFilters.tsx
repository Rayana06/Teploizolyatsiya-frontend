import { Button, Form } from 'react-bootstrap'
import { useEffect, useRef, type ReactNode } from 'react'

interface CatalogFiltersProps {
  children?: ReactNode
  price: number
  minPrice: number
  maxPrice: number
  onPriceChange: (value: number) => void
  onApply: () => void
  insulationType: string
  onTypeChange: (value: string) => void
}

export function CatalogFilters({
  children,
  price,
  minPrice,
  maxPrice,
  onPriceChange,
  onApply,
  insulationType,
  onTypeChange,
}: CatalogFiltersProps) {
  const formatPrice = (value: number) => value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const slider = useRef<HTMLInputElement>(null)
  useEffect(() => {
    slider.current?.style.setProperty('--range-progress', `${((price - minPrice) / (maxPrice - minPrice)) * 100}%`)
  }, [price, minPrice, maxPrice])

  return (
    <Form
      className="filter-panel"
      aria-label="Подбор утеплителя"
      onSubmit={(event) => {
        event.preventDefault()
        onApply()
      }}
    >
      {children}
      <Form.Label className="catalog-control-heading" htmlFor="catalog-type">Тип утеплителя</Form.Label>
      <Form.Select id="catalog-type" value={insulationType} onChange={(event) => onTypeChange(event.target.value)}>
        <option value="">Все типы</option>
        <option value="Минеральная вата">Минеральная вата</option>
        <option value="Минвата">Минвата</option>
        <option value="Пенополистирол">Пенополистирол</option>
        <option value="Пенопласт">Пенопласт</option>
        <option value="PIR-плита">PIR-плита</option>
      </Form.Select>
      <div className="price-filter-row">
        <div className="price-filter">
          <Form.Label htmlFor="catalog-price">Цена до <strong>{formatPrice(price)} ₽/м²</strong></Form.Label>
          <Form.Range
            id="catalog-price"
            ref={slider}
            min={minPrice}
            max={maxPrice}
            step="0.01"
            value={price}
            onChange={(event) => onPriceChange(Number(event.target.value))}
          />
          <div className="price-scale" aria-hidden="true">
            <span>{formatPrice(minPrice)} ₽/м²</span>
            <span>{formatPrice(maxPrice)} ₽/м²</span>
          </div>
        </div>
        <Button type="submit" className="price-apply-button">Подобрать</Button>
      </div>
    </Form>
  )
}
