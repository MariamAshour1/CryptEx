import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import {
  Home,
  Eye,
  BarChart2,
  Zap,
  MoreHorizontal,
  BookOpen,
  Code2,
  GitCompare,
  BookMarked,
  Users,
  X,
} from 'lucide-react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface TabItem {
  label: string
  path: string
  Icon: React.FC<{ size?: number; strokeWidth?: number }>
}

// ---------------------------------------------------------------------------
// Primary tabs (always visible in the bar)
// ---------------------------------------------------------------------------
const PRIMARY_TABS: TabItem[] = [
  { label: 'Home',          path: '/',              Icon: Home     },
  { label: 'How It Works',  path: '/how-it-works',  Icon: BookOpen },
  { label: 'Visualize',     path: '/visualization', Icon: Eye      },
  { label: 'Code',          path: '/code',          Icon: Code2    },
]

// ---------------------------------------------------------------------------
// Secondary tabs (shown in the "More" bottom sheet)
// ---------------------------------------------------------------------------
const SECONDARY_TABS: TabItem[] = [
  { label: 'Analysis',      path: '/analysis',      Icon: BarChart2  },
  { label: 'Compare',       path: '/compare',       Icon: GitCompare },
  { label: 'CTR Attack',    path: '/ctr-attack',    Icon: Zap        },
  { label: 'Team',          path: '/team',          Icon: Users      },
]

// ---------------------------------------------------------------------------
// Helper: is a path currently active?
// ---------------------------------------------------------------------------
function useIsActive(path: string): boolean {
  const { pathname } = useLocation()
  return path === '/' ? pathname === '/' : pathname.startsWith(path)
}

// ---------------------------------------------------------------------------
// Single primary tab button
// ---------------------------------------------------------------------------
const PrimaryTab: React.FC<{ tab: TabItem }> = ({ tab }) => {
  const active = useIsActive(tab.path)

  return (
    <Link
      to={tab.path}
      aria-label={tab.label}
      aria-current={active ? 'page' : undefined}
      className={clsx(
        'flex flex-col items-center justify-center gap-0.5 flex-1',
        'min-h-[44px] px-1 py-1 rounded-xl transition-colors duration-200',
        'outline-none focus-visible:ring-2 focus-visible:ring-neon',
        active ? 'text-neon' : 'text-text2 hover:text-text'
      )}
      style={{ fontFamily: 'Sora, sans-serif' }}
    >
      {/* Animated glow behind icon when active */}
      <div className="relative flex items-center justify-center">
        {active && (
          <motion.span
            layoutId="bottom-tab-active"
            className="absolute w-9 h-9 rounded-xl"
            style={{
              backgroundColor: 'rgba(0,255,195,0.12)',
              boxShadow:       '0 0 12px rgba(0,255,195,0.25)',
            }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            aria-hidden="true"
          />
        )}
        <tab.Icon
          size={20}
          strokeWidth={active ? 2.2 : 1.6}
        />
      </div>
      <span className="text-[10px] font-medium leading-none tracking-wide">
        {tab.label}
      </span>
    </Link>
  )
}

// ---------------------------------------------------------------------------
// "More" button
// ---------------------------------------------------------------------------
const MoreButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="More navigation options"
    className={clsx(
      'flex flex-col items-center justify-center gap-0.5 flex-1',
      'min-h-[44px] px-1 py-1 rounded-xl transition-colors duration-200',
      'text-text2 hover:text-text',
      'outline-none focus-visible:ring-2 focus-visible:ring-neon'
    )}
    style={{ fontFamily: 'Sora, sans-serif' }}
  >
    <MoreHorizontal size={20} strokeWidth={1.6} />
    <span className="text-[10px] font-medium leading-none tracking-wide">More</span>
  </button>
)

// ---------------------------------------------------------------------------
// Bottom sheet – "More" overlay with secondary tabs
// ---------------------------------------------------------------------------
interface BottomSheetProps {
  open: boolean
  onClose: () => void
}

const BottomSheet: React.FC<BottomSheetProps> = ({ open, onClose }) => {
  const { pathname } = useLocation()

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="sheet-backdrop"
            className="fixed inset-0 z-[60]"
            style={{ backgroundColor: 'rgba(2,11,9,0.75)', backdropFilter: 'blur(4px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Sheet panel */}
          <motion.div
            key="sheet-panel"
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
            className="fixed bottom-0 left-0 right-0 z-[70] rounded-t-3xl"
            style={{
              background:         'rgba(6,27,22,0.97)',
              backdropFilter:     'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              borderTop:          '1px solid #126B55',
              borderLeft:         '1px solid rgba(18,107,85,0.4)',
              borderRight:        '1px solid rgba(18,107,85,0.4)',
              paddingBottom:      'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1">
              <span
                className="w-10 h-1 rounded-full"
                style={{ backgroundColor: '#126B55' }}
                aria-hidden="true"
              />
            </div>

            {/* Header row */}
            <div className="flex items-center justify-between px-6 py-3">
              <span
                className="text-neon font-black tracking-widest text-base"
                style={{ fontFamily: 'Orbitron, sans-serif' }}
              >
                CRYPTEX
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close more navigation"
                className={clsx(
                  'w-9 h-9 flex items-center justify-center rounded-full',
                  'border border-border text-text2 hover:text-text hover:border-accent',
                  'transition-colors duration-150',
                  'outline-none focus-visible:ring-2 focus-visible:ring-neon'
                )}
              >
                <X size={16} />
              </button>
            </div>

            {/* Divider */}
            <div className="mx-6 h-px" style={{ backgroundColor: '#126B55' }} aria-hidden="true" />

            {/* Secondary tab links */}
            <nav aria-label="Additional navigation" className="px-4 pt-3 pb-2">
              <ul className="flex flex-col gap-1">
                {SECONDARY_TABS.map((tab) => {
                  const active = isActive(tab.path)
                  return (
                    <li key={tab.path}>
                      <Link
                        to={tab.path}
                        onClick={onClose}
                        aria-current={active ? 'page' : undefined}
                        className={clsx(
                          'flex items-center gap-4 px-4 py-3 rounded-xl',
                          'min-h-[52px] transition-colors duration-150',
                          'outline-none focus-visible:ring-2 focus-visible:ring-neon',
                          active
                            ? 'text-neon bg-[rgba(0,255,195,0.08)] border border-[rgba(0,255,195,0.3)]'
                            : 'text-text2 hover:text-text hover:bg-[rgba(255,255,255,0.03)]'
                        )}
                        style={{ fontFamily: 'Sora, sans-serif' }}
                      >
                        <tab.Icon size={20} strokeWidth={active ? 2.2 : 1.6} />
                        <span className="text-sm font-medium">{tab.label}</span>
                        {active && (
                          <span
                            className="ml-auto text-xs font-mono tracking-widest"
                            style={{ color: '#00DDAA', fontFamily: 'JetBrains Mono, monospace' }}
                          >
                            ACTIVE
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// ---------------------------------------------------------------------------
// BottomTabBar (root export)
// ---------------------------------------------------------------------------
const BottomTabBar: React.FC = () => {
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <>
      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />

      <nav
        role="navigation"
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50"
        style={{
          background:         'rgba(6,27,22,0.95)',
          backdropFilter:     'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderTop:          '1px solid #126B55',
          boxShadow:          '0 -4px 24px rgba(0,0,0,0.5)',
          paddingBottom:      'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div className="flex items-center px-2 py-1">
          {PRIMARY_TABS.map((tab) => (
            <PrimaryTab key={tab.path} tab={tab} />
          ))}
          <MoreButton onClick={() => setSheetOpen(true)} />
        </div>
      </nav>
    </>
  )
}

export default BottomTabBar
