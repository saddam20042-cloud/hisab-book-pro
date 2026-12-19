import {
  Briefcase,
  Building2,
  Car,
  GraduationCap,
  HeartPulse,
  Home,
  Package,
  Percent,
  ShoppingBasket,
  Store,
  Users,
  Wallet,
  Zap,
  CircleDollarSign,
  ReceiptText,
} from 'lucide-react';

interface CategoryIconProps {
  categoryId: string;
  className?: string;
}

export function CategoryIcon({ categoryId, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (categoryId) {
    case 'salary':
      return <Wallet className={className} />;
    case 'business':
      return <Store className={className} />;
    case 'freelance':
      return <Briefcase className={className} />;
    case 'rent_income':
      return <Home className={className} />;
    case 'commission':
      return <Percent className={className} />;
    case 'interest':
      return <Building2 className={className} />;
    case 'other_income':
      return <CircleDollarSign className={className} />;
    case 'ration':
      return <ShoppingBasket className={className} />;
    case 'rent_bill':
      return <Home className={className} />;
    case 'utilities':
      return <Zap className={className} />;
    case 'travel':
      return <Car className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'education':
      return <GraduationCap className={className} />;
    case 'shop_stock':
      return <Package className={className} />;
    case 'family':
      return <Users className={className} />;
    case 'other_expense':
    default:
      return <ReceiptText className={className} />;
  }
}
