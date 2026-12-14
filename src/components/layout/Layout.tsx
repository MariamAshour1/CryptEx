import React from 'react'
import Nav from './Nav'
import BottomTabBar from './BottomTabBar'
import Footer from './Footer'
import { BinaryRain } from '@/components/ui/BinaryRain'

interface LayoutProps {
  children: React.ReactNode
}

/**
 * Root layout shell.
 * - Desktop (≥768 px): floating Nav at the top, main content, Footer.
 * - Mobile  (<768 px): content sits above BottomTabBar; Footer visible too.
 * - Falling binary rain background runs across all pages except Visualization.
 */
const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-bg text-text flex flex-col relative overflow-x-hidden">
      {/* Background Falling Binary Matrix (active on all pages including visualization) */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-25 overflow-hidden" aria-hidden="true">
        <BinaryRain />
      </div>

      {/* Floating nav – visible only on md+ via its own media-query styles */}
      <Nav />

      {/*
        Main content area.
        pt-24  → clears the 64px floating nav + 16px gap on desktop
        pb-24  → clears the BottomTabBar on mobile  (pb-0 on md+)
        md:pb-0 → no bottom padding needed on desktop
      */}
      <main
        id="main-content"
        className="flex-1 pt-24 pb-24 md:pb-0 relative z-10"
        tabIndex={-1}
        aria-label="Main content"
      >
        {children}
      </main>

      <Footer />

      {/* Mobile bottom tab bar – hidden on md+ via its own media-query styles */}
      <BottomTabBar />
    </div>
  )
}

export default Layout
