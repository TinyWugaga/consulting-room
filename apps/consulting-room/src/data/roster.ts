import mentorsJson from './mentors.json';
import productDevelopment from '../assets/avatars/product-development.webp';
import frontendEngineering from '../assets/avatars/frontend-engineering.webp';
import backendEngineering from '../assets/avatars/backend-engineering.webp';
import personalFinance from '../assets/avatars/personal-finance.webp';
import aiEngineering from '../assets/avatars/ai-engineering.webp';

export type Mentor = (typeof mentorsJson)[number];

type Look = { name: string; avatar?: string; accent: string; order: number };

const looks: Record<string, Look> = {
  'product-development': { name: '產品導師', avatar: productDevelopment, accent: '#6178a4', order: 1 },
  'frontend-engineering': { name: '前端導師', avatar: frontendEngineering, accent: '#b67ea9', order: 2 },
  'backend-engineering': { name: '後端導師', avatar: backendEngineering, accent: '#7f9a7b', order: 3 },
  'ai-engineering': { name: 'AI 導師', avatar: aiEngineering, accent: '#6f9bb0', order: 4 },
  'personal-finance': { name: '理財導師', avatar: personalFinance, accent: '#d9695c', order: 5 },
};

const fallback = (m: Mentor): Look => ({ name: `${m.domain}導師`, accent: '#8a817a', order: 99 });

export type RosterMentor = Mentor & Look;

export const roster: RosterMentor[] = mentorsJson
  .map((m) => ({ ...m, ...(looks[m.slug] ?? fallback(m)) }))
  .sort((a, b) => a.order - b.order);

export const bySlug = (slug: string) => roster.find((m) => m.slug === slug);
