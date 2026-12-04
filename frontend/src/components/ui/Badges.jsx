import { formatPrice, levelLabel } from '../../utils/format';

const TYPE_STYLES = {
  simple: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  technical: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200',
  surfing_equipment: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200',
  wearable: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200',
  protection: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
};

const TYPE_LABELS = {
  simple: 'Simple',
  technical: 'Technique',
  surfing_equipment: 'Surf',
  wearable: 'Connecté',
  protection: 'Protection'
};

export function TypeBadge({ productType, className = '' }) {
  return (
    <span className={`badge ${TYPE_STYLES[productType] || TYPE_STYLES.simple} ${className}`}>
      {TYPE_LABELS[productType] || 'Produit'}
    </span>
  );
}

export function LevelBadge({ level }) {
  if (!level) return null;
  return (
    <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-deca-blue/20 dark:text-cyan-200">
      Niveau : {levelLabel(level)}
    </span>
  );
}

export function PriceTag({ pricing, className = '' }) {
  if (!pricing) return null;
  const { price, promoPrice, isPromo } = pricing;
  const onSale = isPromo || (promoPrice != null && promoPrice < price);
  return (
    <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${className}`}>
      <span className={`text-lg font-extrabold ${onSale ? 'text-red-600 dark:text-red-400' : 'text-deca-deep dark:text-white'}`}>
        {formatPrice(onSale ? promoPrice : price)}
      </span>
      {onSale && <span className="text-sm text-slate-600 line-through dark:text-slate-400">{formatPrice(price)}</span>}
    </div>
  );
}
