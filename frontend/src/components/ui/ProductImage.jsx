import { useEffect, useRef, useState } from 'react';
import { resolveProductImage, fallbackImage } from '../../utils/images';

/**
 * ProductImage — affiche l'image d'un produit avec repli automatique.
 * Ne présente jamais d'image cassée. La source est recalculée quand le produit
 * ou l'index change (navigation d'une fiche à l'autre sans remontage).
 */
export default function ProductImage({ product, index = 0, alt, className = '', label }) {
  const [src, setSrc] = useState(() => resolveProductImage(product, index) || fallbackImage(label));
  const [loaded, setLoaded] = useState(false);
  // Évite toute boucle si l'image de repli échoue à son tour.
  const usedFallback = useRef(false);

  useEffect(() => {
    usedFallback.current = false;
    setSrc(resolveProductImage(product, index) || fallbackImage(label));
    setLoaded(false);
  }, [product, index, label]);

  const handleError = () => {
    if (usedFallback.current) {
      // Le repli a lui aussi échoué : on révèle l'image plutôt que de laisser
      // un squelette de chargement permanent.
      setLoaded(true);
      return;
    }
    usedFallback.current = true;
    setSrc(fallbackImage(product?.subCategory || product?.name || label || 'sport'));
  };

  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {!loaded && <span className="skeleton absolute inset-0 block" aria-hidden="true" />}
      <img
        src={src}
        alt={alt || product?.name || 'Image produit'}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`h-full w-full object-cover transition-all duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
      />
    </span>
  );
}
