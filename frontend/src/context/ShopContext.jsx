import { createContext, useContext, useCallback, useEffect, useState } from 'react'
import { getCart, getWishlist, addToCart as apiAddToCart, setCartQty as apiSetQty, removeFromCart as apiRemove, toggleWishlist as apiToggleWish } from '../services/dataService'
import { useAuth } from './AuthContext'

const ShopContext = createContext(null)
export const useShop = () => useContext(ShopContext)

export function ShopProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState({ items: [], subtotal: 0, count: 0 })
  const [wishlist, setWishlist] = useState([])

  const refresh = useCallback(async () => {
    if (!user) { setCart({ items: [], subtotal: 0, count: 0 }); setWishlist([]); return }
    try {
      const [c, w] = await Promise.all([getCart(), getWishlist()])
      setCart(c || { items: [], subtotal: 0, count: 0 })
      setWishlist(Array.isArray(w) ? w : [])
    } catch { /* Demo Mode fallback inside dataService already handles offline */ }
  }, [user])

  useEffect(() => { refresh() }, [refresh])

  async function addToCart(productId, quantity = 1) {
    const c = await apiAddToCart(productId, quantity)
    if (c) setCart(c)
    return c
  }
  async function setQty(productId, quantity) {
    const c = await apiSetQty(productId, quantity)
    if (c) setCart(c)
  }
  async function removeItem(productId) {
    const c = await apiRemove(productId)
    if (c) setCart(c)
  }
  async function toggleWish(productId) {
    const r = await apiToggleWish(productId)
    await refresh()
    return r
  }
  const isWished = (productId) => wishlist.some((w) => Number(w.product_id || w.id) === Number(productId))

  return (
    <ShopContext.Provider value={{ cart, wishlist, refresh, addToCart, setQty, removeItem, toggleWish, isWished }}>
      {children}
    </ShopContext.Provider>
  )
}
