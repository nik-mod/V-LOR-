// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest'
import { quantityLimit, useCommerce } from '../../src/commerce/store'

describe('shopping bag', () => {
  beforeEach(() => {
    localStorage.clear()
    useCommerce.setState({ bag: [], wishlist: [], checkoutKey: null })
  })

  it('enforces stock limits across repeated adds and quantity edits', () => {
    const { addToBag, setQuantity } = useCommerce.getState()
    expect(quantityLimit(20)).toBe(10)
    expect(addToBag('jacket', 'jacket-s', 1)).toBe(true)
    expect(addToBag('jacket', 'jacket-s', 1)).toBe(false)
    setQuantity('jacket-s', 2, 1)
    setQuantity('jacket-s', 0, 1)
    expect(useCommerce.getState().bag).toEqual([{ productSlug: 'jacket', variantId: 'jacket-s', quantity: 1 }])
  })

  it('reuses an unchanged order key and preserves changes made during checkout', () => {
    const { addToBag, beginCheckout, completeCheckout } = useCommerce.getState()
    addToBag('jacket', 'jacket-s', 5)
    const key = beginCheckout()
    expect(beginCheckout()).toBe(key)
    addToBag('jacket', 'jacket-s', 5)
    completeCheckout(key)
    expect(useCommerce.getState().bag[0].quantity).toBe(2)
    const updatedKey = beginCheckout()
    expect(updatedKey).not.toBe(key)
    completeCheckout(updatedKey)
    expect(useCommerce.getState().bag).toEqual([])
  })
})
