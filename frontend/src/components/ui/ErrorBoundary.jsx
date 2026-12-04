import { Component } from 'react';
import { AlertOctagon, RotateCw, Home } from 'lucide-react';
import { toErrorMessage } from '../../lib/errorMessage.js';

/**
 * ErrorBoundary — Filet de sécurité global.
 * -----------------------------------------------------------------------------
 * Sans lui, toute exception pendant le rendu démonte l'arbre React entier et
 * laisse une PAGE BLANCHE (cas typique en production). Ici, on affiche un écran
 * lisible avec un message TOUJOURS converti en chaîne (jamais un objet) et des
 * actions de récupération : réessayer le rendu ou recharger l'application.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Trace conservée dans la console pour le diagnostic (jamais affichée brute).
    console.error('[ErrorBoundary] Erreur de rendu interceptée :', error, info);
  }

  handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const message = toErrorMessage(error, 'Une erreur inattendue est survenue.');

    return (
      <div className="flex min-h-screen items-center justify-center bg-deca-foam px-4 py-12 dark:bg-deca-navy">
        <div
          role="alert"
          className="card w-full max-w-lg p-8 text-center"
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-500/15 text-red-600 dark:text-red-300">
            <AlertOctagon className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-black text-deca-deep dark:text-white">
            Une erreur est survenue
          </h1>
          <p className="mt-2 break-words text-sm text-deca-deep/70 dark:text-slate-300">{message}</p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={this.handleRetry} className="btn-primary">
              <RotateCw className="h-4 w-4" aria-hidden="true" /> Réessayer
            </button>
            <a href="/" className="btn-ghost">
              <Home className="h-4 w-4" aria-hidden="true" /> Retour à l’accueil
            </a>
          </div>

          <p className="mt-6 text-xs text-deca-deep/50 dark:text-slate-400">
            Si le problème persiste après rechargement, l’API est peut-être injoignable.
          </p>
        </div>
      </div>
    );
  }
}
