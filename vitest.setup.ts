import '@testing-library/jest-dom/vitest'

// jsdom doesn't implement scrolling; avoid "not implemented" noise.
window.scrollTo = () => {}

// jsdom has no matchMedia; framer-motion's reduced-motion check expects it.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false, media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {},
      addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    }) as MediaQueryList
}
