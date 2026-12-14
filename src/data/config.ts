// CRYPTEX site configuration
// Edit this file to customize team info, YouTube URLs, and social links.

export const SITE_CONFIG = {
  name: 'CRYPTEX' as const,
  tagline: 'Three Algorithms. One Mystery.',
  slogan: 'Encrypt. Decrypt. Protect.',
  defaultMessage: 'HELLO WORLD, WELCOME TO CRYPTEX',

  // Paste YouTube embed URLs here when available
  youtubeUrls: {
    aes: '',    // e.g. 'https://www.youtube.com/embed/VIDEO_ID'
    rsa: '',
    sha256: '',
  },

  team: {
    supervisor: {
      name: 'Prof. Wael Abd Elkader Awad',
      role: 'Project Supervisor · Cryptographic Systems',
      emoji: '🎓 🛡️',
      photo: '', // set to public image URL or leave empty for project emoji
    },
    coSupervisor: {
      name: 'Eng. Ebrahim Elgazar',
      role: 'Co-Supervisor · Algorithm Verification',
      emoji: '🔬 ⚙️',
      photo: '',
    },
    members: [
      { name: 'Mariam Ashour', role: 'AES Architecture & Symmetric Engine', emoji: '🔐 ⚡', photo: '', github: '', linkedin: '' },
      { name: 'Ali Eleter',    role: 'RSA Asymmetric & Number Theory',     emoji: '🗝️ 🔢', photo: '', github: '', linkedin: '' },
      { name: 'Farah Sameh',  role: 'SHA-256 Digest & Hash Integrity',    emoji: '🛡️ 🌀', photo: '', github: '', linkedin: '' },
      { name: 'Nada Khaled',  role: 'Cryptanalysis & Attack Simulation',   emoji: '🔍 📊', photo: '', github: '', linkedin: '' },
      { name: 'Menna Ragab',  role: 'Security UI & Visualizer Engine',    emoji: '✨ 💻', photo: '', github: '', linkedin: '' },
    ],
  },
} as const

export type TeamMember = typeof SITE_CONFIG.team.members[number]
