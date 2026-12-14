import React, { lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Layout from './components/layout/Layout'

// Lazy-loaded page components
const Home         = lazy(() => import('./pages/Home'))
const HowItWorks   = lazy(() => import('./pages/HowItWorks'))
const Visualization = lazy(() => import('./pages/Visualization'))
const Code         = lazy(() => import('./pages/Code'))
const Analysis     = lazy(() => import('./pages/Analysis'))
const Compare      = lazy(() => import('./pages/Compare'))
const CtrAttack    = lazy(() => import('./pages/CtrAttack'))
const Team         = lazy(() => import('./pages/Team'))

// Full-screen spinner shown while lazy chunks load
const PageSpinner: React.FC = () => (
  <div
    className="fixed inset-0 flex items-center justify-center bg-bg z-[200]"
    role="status"
    aria-label="Loading page"
  >
    <div className="relative flex items-center justify-center">
      {/* Outer ring */}
      <motion.span
        className="absolute w-16 h-16 rounded-full border-2 border-border"
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        style={{ borderTopColor: '#00FFC3' }}
      />
      {/* Inner ring */}
      <motion.span
        className="absolute w-10 h-10 rounded-full border-2 border-border"
        animate={{ rotate: -360 }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
        style={{ borderTopColor: '#00DDAA' }}
      />
      {/* Centre dot */}
      <span className="w-3 h-3 rounded-full bg-neon" />
    </div>
    <span className="sr-only">Loading…</span>
  </div>
)

// Page-transition variants (fade + slight upward slide)
const pageVariants: any = {
  initial:  { opacity: 0, y: 14 },
  animate:  { opacity: 1, y: 0,  transition: { duration: 0.35, ease: 'easeOut' } },
  exit:     { opacity: 0, y: -10, transition: { duration: 0.2,  ease: 'easeIn'  } },
}

// Animated wrapper applied to every route
const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    variants={pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    className="min-h-screen"
  >
    {children}
  </motion.div>
)

const App: React.FC = () => {
  const location = useLocation()

  return (
    <Layout>
      <Suspense fallback={<PageSpinner />}>
        <AnimatePresence mode="wait" initial={false}>
          <Routes location={location} key={location.pathname}>
            <Route
              path="/"
              element={
                <PageTransition>
                  <Home />
                </PageTransition>
              }
            />
            <Route
              path="/how-it-works"
              element={
                <PageTransition>
                  <HowItWorks />
                </PageTransition>
              }
            />
            <Route
              path="/visualization"
              element={
                <PageTransition>
                  <Visualization />
                </PageTransition>
              }
            />
            <Route
              path="/code"
              element={
                <PageTransition>
                  <Code />
                </PageTransition>
              }
            />
            <Route
              path="/analysis"
              element={
                <PageTransition>
                  <Analysis />
                </PageTransition>
              }
            />
            <Route
              path="/compare"
              element={
                <PageTransition>
                  <Compare />
                </PageTransition>
              }
            />
            <Route
              path="/ctr-attack"
              element={
                <PageTransition>
                  <CtrAttack />
                </PageTransition>
              }
            />
            <Route
              path="/team"
              element={
                <PageTransition>
                  <Team />
                </PageTransition>
              }
            />
          </Routes>
        </AnimatePresence>
      </Suspense>
    </Layout>
  )
}

export default App
