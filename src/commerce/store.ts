import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type BagLine = {
  productSlug: string
  variantId: string
  quantity: number
}

type Commerce = {
  bag: BagLine[]
  wishlist: string[]
  checkoutKey: string | null
  addToBag: (productSlug: string, variantId: string, stock: number) => boolean
  setQuantity: (variantId: string, quantity: number, stock: number) => void
  removeFromBag: (variantId: string) => void
  toggleWishlist: (productSlug: string) => void
  beginCheckout: () => string
  completeCheckout: (checkoutKey: string) => void
}

export function quantityLimit(stock: number) {
  return Math.min(10, Math.max(0, Math.floor(stock)))
}

export const bagLineLimit = 20

export const useCommerce = create<Commerce>()(persist((set, get) => ({
  bag: [],
  wishlist: [],
  checkoutKey: null,
  addToBag: (productSlug, variantId, stock) => {
    const bag = get().bag
    const existing = bag.find((line) => line.variantId === variantId)
    const quantity = (existing?.quantity ?? 0) + 1
    if (quantity > quantityLimit(stock) || (!existing && bag.length >= bagLineLimit)) return false
    set({
      bag: existing
        ? bag.map((line) => line.variantId === variantId ? { ...line, quantity } : line)
        : [...bag, { productSlug, variantId, quantity }],
      checkoutKey: null,
    })
    return true
  },
  setQuantity: (variantId, quantity, stock) => {
    const limit = quantityLimit(stock)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > limit) return
    set((state) => ({
      bag: state.bag.map((line) => line.variantId === variantId ? { ...line, quantity } : line),
      checkoutKey: null,
    }))
  },
  removeFromBag: (variantId) => set((state) => ({
    bag: state.bag.filter((line) => line.variantId !== variantId),
    checkoutKey: null,
  })),
  toggleWishlist: (productSlug) => set((state) => ({
    wishlist: state.wishlist.includes(productSlug)
      ? state.wishlist.filter((slug) => slug !== productSlug)
      : [...state.wishlist, productSlug],
  })),
  beginCheckout: () => {
    const existing = get().checkoutKey
    if (existing) return existing
    const checkoutKey = crypto.randomUUID()
    set({ checkoutKey })
    return checkoutKey
  },
  completeCheckout: (checkoutKey) => {
    if (get().checkoutKey === checkoutKey) set({ bag: [], checkoutKey: null })
  },
}), {
  name: 'velor-commerce',
  partialize: ({ bag, wishlist, checkoutKey }) => ({ bag, wishlist, checkoutKey }),
}))
