import { useCallback, useEffect, useMemo, useState } from 'react';
import { PackagePlus, RefreshCw } from 'lucide-react';
import { productsApi } from '../../api/endpoints';
import { formatPrice } from '../../utils/format';

const THRESHOLD = 50;
const ROLES = [
  { key: 'board', label: 'Planche', pattern: /planche|board/i },
  { key: 'leash', label: 'Leash', pattern: /leash/i },
  { key: 'wax', label: 'Wax', pattern: /wax/i },
  { key: 'fins', label: 'Ailerons', pattern: /aileron|fin\b/i }
];

function currentPrice(product) {
  const pricing = product?.pricing || {};
  return pricing.isPromo && Number.isFinite(Number(pricing.promoPrice))
    ? Number(pricing.promoPrice)
    : Number(pricing.price);
}

/** Compose un pack à partir des produits surf et prix du catalogue. */
export default function SessionPack({ product }) {
  const isBoard = product?.productType === 'surfing_equipment'
    && /planche|board/i.test(`${product?.technicalSpecs?.boardType || ''} ${product?.name || ''}`);
  const [catalogue, setCatalogue] = useState([]);
  const [selection, setSelection] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await productsApi.list();
      const all = (result?.products || []).filter((item) =>
        item?.pricing && Number.isFinite(currentPrice(item)) && currentPrice(item) >= 0
      );
      setCatalogue(all);
      const defaults = {};
      for (const role of ROLES) {
        const related = (product.relatedAccessories || []).find((item) =>
          role.pattern.test(item.name || '')
        );
        const match = related && all.find((item) => String(item.id) === String(related.supermodelId));
        const fallback = all.find((item) => role.pattern.test(item.name || '') && (
          item.surfing || (item.sports || []).some((sport) => /surf/i.test(sport))
        ));
        if (role.key === 'board') defaults[role.key] = String(product.id);
        else if (match || fallback) defaults[role.key] = String((match || fallback).id);
      }
      setSelection(defaults);
    } catch (err) {
      setError(err.friendlyMessage || 'Le catalogue du pack est indisponible.');
    } finally {
      setLoading(false);
    }
  }, [product.id, product.relatedAccessories]);

  useEffect(() => { if (isBoard) load(); }, [isBoard, load]);

  const choices = useMemo(() => Object.fromEntries(ROLES.map((role) => [
    role.key,
    catalogue.filter((item) => role.pattern.test(item.name || '') && (
      role.key === 'board'
        ? /planche|board/i.test(`${item.technicalSpecs?.boardType || ''} ${item.name || ''}`)
        : item.surfing || (item.sports || []).some((sport) => /surf/i.test(sport))
    ))
  ])), [catalogue]);
  const selectedProducts = ROLES.map((role) => catalogue.find((item) => String(item.id) === selection[role.key])).filter(Boolean);
  const total = selectedProducts.reduce((sum, item) => sum + currentPrice(item), 0);
  const progress = Math.min(100, (total / THRESHOLD) * 100);

  if (!isBoard) return null;

  return (
    <section className="card space-y-4 p-5" aria-labelledby={`session-pack-${product.id}`} aria-busy={loading}>
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
          <PackagePlus className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`session-pack-${product.id}`} className="text-lg font-extrabold text-deca-deep dark:text-white">Composer mon pack session</h2>
          <p className="text-sm text-deca-deep/65 dark:text-slate-300">Équipement surf sélectionné dans le catalogue.</p>
        </div>
      </header>

      {loading ? (
        <p className="text-sm text-deca-deep/70 dark:text-slate-300" role="status">Chargement des produits du catalogue…</p>
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-3" role="status">
          <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
          <button type="button" onClick={load} className="btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden="true" /> Réessayer</button>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((role) => (
              <label key={role.key} className="label">
                {role.label}
                <select
                  className="input mt-1 w-full"
                  value={selection[role.key] || ''}
                  onChange={(event) => setSelection((current) => ({ ...current, [role.key]: event.target.value }))}
                  disabled={!choices[role.key]?.length}
                >
                  {!choices[role.key]?.length && <option value="">Aucune référence au catalogue</option>}
                  {choices[role.key]?.map((item) => (
                    <option key={item.id} value={item.id}>{item.name} · {formatPrice(currentPrice(item), item.pricing?.currency)}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="rounded-2xl bg-deca-foam p-4 dark:bg-white/5" aria-live="polite">
            <p className="flex justify-between gap-3 text-sm text-deca-deep dark:text-slate-100">
              <span>Total des articles sélectionnés</span>
              <strong>{formatPrice(total, product.pricing?.currency || 'EUR')}</strong>
            </p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10" role="progressbar" aria-label="Progression vers le seuil de livraison offerte" aria-valuemin="0" aria-valuemax={THRESHOLD} aria-valuenow={Math.min(total, THRESHOLD)}>
              <div className="h-full rounded-full bg-[color:var(--accent,#087f8c)] transition-[width] duration-500" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-deca-deep/70 dark:text-slate-300">
              {total >= THRESHOLD
                ? `Seuil de livraison offerte de ${formatPrice(THRESHOLD)} atteint.`
                : `${formatPrice(THRESHOLD - total)} pour atteindre le seuil de livraison offerte (${formatPrice(THRESHOLD)}).`}
            </p>
            {selectedProducts.length < ROLES.length && (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">
                Le catalogue ne référence pas encore toutes les catégories requises ; le total couvre uniquement les articles sélectionnés.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
