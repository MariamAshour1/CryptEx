import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'

// ---------------------------------------------------------------------------
// Navigation link definitions with exact FontAwesome icons from reference project
// ---------------------------------------------------------------------------
interface NavLink {
  label: string
  path: string
  icon: string
}

const NAV_LINKS: NavLink[] = [
  { label: 'Home',          path: '/',              icon: 'fas fa-home' },
  { label: 'Algorithms',    path: '/how-it-works',  icon: 'fas fa-microchip' },
  { label: 'Visualization', path: '/visualization', icon: 'fas fa-eye' },
  { label: 'Analysis',      path: '/analysis',      icon: 'fas fa-chart-column' },
  { label: 'Compare',       path: '/compare',       icon: 'fas fa-table-columns' },
  { label: 'CTR Attack',    path: '/ctr-attack',    icon: 'fas fa-shield-virus' },
  { label: 'Source Code',   path: '/code',          icon: 'fas fa-code' },
  { label: 'About Project', path: '/team',          icon: 'fas fa-circle-info' },
]

// ---------------------------------------------------------------------------
// CryptEx Exact Reference Logo (Shield-Halved in Glowing Neon Rounded Square)
// ---------------------------------------------------------------------------
const CryptExLogo: React.FC = () => (
  <Link
    to="/"
    className="flex items-center gap-3 group outline-none focus-visible:ring-2 focus-visible:ring-neon rounded-xl select-none"
    aria-label="CryptEx – go to home"
  >
    <div
      className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:shadow-[0_0_20px_rgba(0,245,160,0.5)]"
      style={{
        background: 'rgba(0, 245, 160, 0.12)',
        border: '1.5px solid #00f5a0',
        boxShadow: '0 0 15px rgba(0, 245, 160, 0.25)',
      }}
    >
      <i className="fas fa-shield-halved text-[#00f5a0] text-lg" aria-hidden="true" />
    </div>

    <div className="flex flex-col text-left">
      <div className="flex items-center gap-2">
        <span
          className="font-bold text-base text-white tracking-tight leading-none"
          style={{ fontFamily: 'Orbitron, sans-serif' }}
        >
          Crypt<span className="text-[#00f5a0]">Ex</span>
        </span>
        <span
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider"
          style={{
            background: 'rgba(0, 245, 160, 0.1)',
            border: '1px solid rgba(0, 245, 160, 0.35)',
            color: '#00f5a0',
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#00f5a0] animate-pulse" />
          ONLINE
        </span>
      </div>
      <span className="text-[9px] text-[#5e857e] tracking-wider uppercase font-mono font-medium hidden 2xl:inline mt-0.5">
        EXPLORE THE WORLD OF CRYPTOGRAPHY
      </span>
    </div>
  </Link>
)

// ---------------------------------------------------------------------------
// Individual nav link with icon and animated active-pill
// ---------------------------------------------------------------------------
interface NavItemProps {
  link: NavLink
  isActive: boolean
  layoutId: string
}

const NavItem: React.FC<NavItemProps> = ({ link, isActive, layoutId }) => (
  <Link
    to={link.path}
    aria-current={isActive ? 'page' : undefined}
    className={clsx(
      'relative px-3 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200',
      'outline-none focus-visible:ring-2 focus-visible:ring-neon',
      'min-h-[38px] flex items-center gap-2 whitespace-nowrap',
      isActive ? 'text-[#00f5a0]' : 'text-text2 hover:text-white'
    )}
    style={{ fontFamily: 'Sora, sans-serif' }}
  >
    {/* Animated glowing pill behind active link */}
    <AnimatePresence>
      {isActive && (
        <motion.span
          layoutId={layoutId}
          className="absolute inset-0 rounded-full"
          style={{
            backgroundColor: 'rgba(0, 245, 160, 0.12)',
            border: '1px solid rgba(0, 245, 160, 0.45)',
            boxShadow: '0 0 12px rgba(0, 245, 160, 0.25)',
          }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          aria-hidden="true"
        />
      )}
    </AnimatePresence>
    <i className={clsx(link.icon, 'text-xs relative z-10', isActive ? 'text-[#00f5a0]' : 'text-[#749b95]')} aria-hidden="true" />
    <span className="relative z-10">{link.label}</span>
  </Link>
)

// ---------------------------------------------------------------------------
// Nav
// ---------------------------------------------------------------------------
const Nav: React.FC = () => {
  const location  = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const ticking   = useRef(false)

  useEffect(() => {
    const onScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 20)
          ticking.current = false
        })
        ticking.current = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(path)

  return (
    <motion.header
      role="navigation"
      aria-label="Main navigation"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: scrolled ? 0.95 : 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      className="hidden md:flex fixed top-4 left-1/2 -translate-x-1/2 z-50 w-auto max-w-[98vw]"
    >
      <div
        className="flex items-center gap-2 px-4 py-2 rounded-2xl"
        style={{
          background: 'rgba(6, 22, 20, 0.92)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(0, 245, 160, 0.28)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.7), 0 0 20px rgba(0, 245, 160, 0.12)',
        }}
      >
        {/* Exact Logo from Reference */}
        <CryptExLogo />

        {/* Divider */}
        <span
          className="mx-2.5 h-6 w-px flex-shrink-0"
          style={{ backgroundColor: 'rgba(0, 245, 160, 0.2)' }}
          aria-hidden="true"
        />

        {/* Navigation Links with Icons */}
        <nav className="flex items-center gap-1" role="list">
          {NAV_LINKS.map((link) => (
            <div key={link.path} role="listitem">
              <NavItem
                link={link}
                isActive={isActive(link.path)}
                layoutId="nav-active-pill"
              />
            </div>
          ))}
        </nav>

        {/* Divider */}
        <span
          className="mx-2.5 h-6 w-px flex-shrink-0 hidden xl:inline"
          style={{ backgroundColor: 'rgba(0, 245, 160, 0.2)' }}
          aria-hidden="true"
        />

        {/* Console Action Button */}
        <Link
          to="/visualization"
          className="hidden xl:flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-xs font-bold tracking-wider transition-all duration-200 hover:shadow-[0_0_15px_rgba(0,245,160,0.4)]"
          style={{
            background: 'rgba(0, 245, 160, 0.1)',
            border: '1px solid #00f5a0',
            color: '#00f5a0',
          }}
        >
          <i className="fas fa-terminal text-xs" aria-hidden="true" />
          <span>Console</span>
        </Link>
      </div>
    </motion.header>
  )
}

export default Nav
