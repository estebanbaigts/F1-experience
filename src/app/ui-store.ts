import { createStore } from '../lib/store'

export const uiStore = createStore({
  /** The opening light reveal has finished: titles may appear. */
  revealed: false,
  /** The film has reached an act whose assets are still downloading. */
  waiting: false,
  /** The visitor has taken the camera in the garage: the opening title leaves. */
  explored: false,
})
