import { createStore } from '../lib/store'

export const uiStore = createStore({
  /** The opening light reveal has finished: titles may appear. */
  revealed: false,
})
