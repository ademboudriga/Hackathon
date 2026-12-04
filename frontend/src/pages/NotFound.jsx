import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Waves, Home as HomeIcon, Search } from 'lucide-react';
import WaveDivider from '../components/ui/WaveDivider';

export default function NotFound() {
  return (
    <div className="container-app flex min-h-[70vh] flex-col items-center justify-center text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="grid h-20 w-20 place-items-center rounded-3xl bg-ocean-gradient text-white"
      >
        <Waves className="h-10 w-10" aria-hidden="true" />
      </motion.div>
      <div className="w-full max-w-lg">
        <h1 className="not-found-404 mt-6 text-5xl font-black text-deca-deep dark:text-white">404</h1>
        <WaveDivider className="ocean-decoration mt-2 h-12 w-full" />
      </div>
      <p className="mt-2 text-lg font-semibold text-deca-deep/80 dark:text-slate-300">
        Cette vague n'existe pas.
      </p>
      <p className="mt-1 max-w-md text-sm text-deca-deep/60 dark:text-slate-400">
        La page que vous recherchez a peut-être été déplacée ou n'existe plus.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary"><HomeIcon className="h-4 w-4" aria-hidden="true" /> Retour à l'accueil</Link>
        <Link to="/boutique" className="btn-secondary"><Search className="h-4 w-4" aria-hidden="true" /> Voir la boutique</Link>
      </div>
    </div>
  );
}
