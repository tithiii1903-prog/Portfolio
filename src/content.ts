/**
 * Editable portfolio content — update all personal text, skills, projects,
 * certificate, links, and feedback endpoint here.
 */

export interface SkillItem {
  name: string;
  icon:
    | 'react'
    | 'nextjs'
    | 'js'
    | 'ts'
    | 'node'
    | 'python'
    | 'design'
    | 'gsap'
    | 'three'
    | 'tailwind'
    | 'api'
    | 'figma';
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
  thumbnail: string | null; // e.g. '/assets/project-1.jpg', or null to show labelled placeholder
  liveUrl: string;
  sourceUrl: string;
  handwrittenNote: string;
  postmarkCity: string;
  year: string;
}

export const portfolioContent = {
  meta: {
    siteTitle: '[Your Name] — Creative Developer',
    name: '[Your Name]',
    role: 'Creative Developer & Interactive Storyteller',
    year: '2026',
  },

  hero: {
    eyebrow: 'A Scroll-Driven Feature',
    headline: '[Your Name]',
    subheadline: 'Creative Developer · Motion & Analog Craft',
    scrollPrompt: 'Scroll to begin the reel',
  },

  projector: {
    title: 'Selected Work',
    yearRange: '[2022 — 2026]',
    intro: 'Crafting tactile digital experiences where cinema, sound, and precision engineering meet.',
  },

  skills: [
    { name: 'React', icon: 'react' },
    { name: 'Next.js', icon: 'nextjs' },
    { name: 'JavaScript', icon: 'js' },
    { name: 'TypeScript', icon: 'ts' },
    { name: 'Node.js', icon: 'node' },
    { name: 'Python', icon: 'python' },
    { name: 'UI/UX Design', icon: 'design' },
    { name: 'GSAP', icon: 'gsap' },
    { name: 'Three.js', icon: 'three' },
    { name: 'Tailwind CSS', icon: 'tailwind' },
    { name: 'REST APIs', icon: 'api' },
    { name: 'Figma', icon: 'figma' },
  ] satisfies SkillItem[],

  projects: [
    {
      id: 'proj-1',
      title: '[Project Title 01]',
      description:
        '[Short description of your flagship interactive web experience, architecture, and motion craft.]',
      tags: ['TypeScript', 'GSAP', 'WebGL'],
      thumbnail: null,
      liveUrl: 'https://example.com',
      sourceUrl: 'https://github.com/yourhandle/project-1',
      handwrittenNote: 'made with ♥',
      postmarkCity: 'MUMBAI',
      year: '2025',
    },
    {
      id: 'proj-2',
      title: '[Project Title 02]',
      description:
        '[Short description of your full-stack or design-system project with real-time responsiveness.]',
      tags: ['Next.js', 'Tailwind', 'Node.js'],
      thumbnail: null,
      liveUrl: 'https://example.com',
      sourceUrl: 'https://github.com/yourhandle/project-2',
      handwrittenNote: 'late night edit',
      postmarkCity: 'LONDON',
      year: '2024',
    },
    {
      id: 'proj-3',
      title: '[Project Title 03]',
      description:
        '[Short description of your experimental 3D, audio-reactive, or editorial storytelling build.]',
      tags: ['Three.js', 'GLSL', 'Python'],
      thumbnail: null,
      liveUrl: 'https://example.com',
      sourceUrl: 'https://github.com/yourhandle/project-3',
      handwrittenNote: 'director’s cut',
      postmarkCity: 'TOKYO',
      year: '2024',
    },
  ] satisfies ProjectItem[],

  certificate: {
    image: null as string | null, // e.g. '/assets/certificate.png'
    title: '[Certificate Name]',
    issuer: '[Issuer]',
    year: '[Year]',
  },

  feedback: {
    demoText: 'Loved your work!',
    placeholderName: 'Your name (optional)',
    endpoint: '', // e.g. 'https://formspree.io/f/your-id' or '/api/note'
  },

  footer: {
    signOff: "Let's create something timeless.",
    links: {
      linkedin: 'https://linkedin.com/in/yourhandle',
      github: 'https://github.com/yourhandle',
      email: 'mailto:hello@yourdomain.com',
    },
  },
} as const;
