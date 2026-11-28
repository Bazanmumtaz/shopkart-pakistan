import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Topbar from '../components/Topbar'
import ProductCard from '../components/ProductCard'
import { EmptyState } from '../components/OrderTimeline'
import { getCategories, getProducts } from '../services/dataService'

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const search = params.get('search') || ''
  const category = params.get('category') || ''
  const sort = params.get('sort') || ''
  const minPrice = params.get('min_price') || ''
  const maxPrice = params.get('max_price') || ''
  const minRating = params.get('min_rating') || ''

  useEffect(() => { getCategories().then(setCategories).catch(() => {}) }, [])
  useEffect(() => {
    setLoading(true)
    getProducts({ search, category, sort, min_price: minPrice, max_price: maxPrice, min_rating: minRating, page, limit: 12 })
      .then((r) => { setProducts(r.products || []); setTotal(r.total || 0); setPages(r.pages || 1); setError('') })
      .catch((e) => setError(e.response?.data?.message || e.message))
      .finally(() => setLoading(false))
  }, [search, category, sort, minPrice, maxPrice, minRating, page])

  function update(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setPage(1); setParams(next)
  }

  return (
    <div>
      <Topbar />
      <div className="page">
        <h1>Shop All Products</h1>
        <p className="muted">{total} product(s) found</p>
        <div className="card">
          <div className="filters">
            <input className="search" placeholder="Search products…" defaultValue={search} onKeyDown={(e) => { if (e.key === 'Enter') update('search', e.target.value) }} />
            <select value={category} onChange={(e) => update('category', e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
            <input type="number" placeholder="Min price" style={{ width: 120 }} defaultValue={minPrice} onBlur={(e) => update('min_price', e.target.value)} />
            <input type="number" placeholder="Max price" style={{ width: 120 }} defaultValue={maxPrice} onBlur={(e) => update('max_price', e.target.value)} />
            <select value={minRating} onChange={(e) => update('min_rating', e.target.value)}>
              <option value="">Any rating</option>
              <option value="4">4★ & up</option>
              <option value="4.5">4.5★ & up</option>
              <option value="5">5★ only</option>
            </select>
            <select value={sort} onChange={(e) => update('sort', e.target.value)}>
              <option value="">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="featured">Featured</option>
            </select>
          </div>
        </div>
        {loading ? <p className="muted">Loading products…</p>
          : error ? <p className="error">{error}</p>
          : products.length === 0 ? <EmptyState icon="🔍" title="No products found" text="Try a different search or clear the filters." />
          : <div className="products-grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
        {pages > 1 && (
          <div className="pagination">
            <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
            <span className="muted">Page {page} of {pages}</span>
            <button className="btn btn-ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  )
}
