import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Compass,
  Cpu,
  FileText,
  Film,
  Globe,
  Link2,
  Mail,
  Megaphone,
  PenTool,
  Search,
  Share2,
  Shield,
  ShoppingBag,
  Target,
  UserCheck,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '../types/models';

const ICON_MAP: Record<string, LucideIcon> = {
  Compass,
  Share2,
  Users,
  Search,
  Target,
  Megaphone,
  Mail,
  FileText,
  PenTool,
  UserCheck,
  ShoppingBag,
  Link2,
  BarChart3,
  Workflow,
  Globe,
  Film,
  Cpu,
  Briefcase,
  Shield,
};

interface CategoryCardProps {
  category: Category;
  courseCount: number;
}

export function CategoryCard({ category, courseCount }: CategoryCardProps) {
  const Icon = ICON_MAP[category.icon] ?? Compass;

  return (
    <Link
      to={`/categorie/${category.slug}`}
      className="group flex flex-col justify-between bg-white border border-[#E2E8F0] hover:border-[#38BDF8] rounded-xl p-5 transition-colors"
    >
      <div>
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="w-9 h-9 rounded-lg bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            {courseCount === 1 ? '1 corso' : `${courseCount} corsi`}
          </span>
        </div>
        <h3 className="font-display text-base font-semibold text-[#0F172A] group-hover:text-[#0369A1] transition-colors mb-1.5">
          {category.name}
        </h3>
        <p className="text-sm text-[#64748B] leading-relaxed line-clamp-2">
          {category.description}
        </p>
      </div>
      <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs font-medium text-[#0369A1]">
        <span>Esplora categoria</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
    </Link>
  );
}
