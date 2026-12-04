import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Header from './Header';
import Footer from './Footer';
import AccessibilityHelp from './AccessibilityHelp';
import { usePreferences } from '../../context/PreferencesContext';

/** Conteneur global : header + contenu + footer. Gère le skip-link a11y. */
export default function Layout() {
  const { pathname } = useLocation();
  const { simpleMode, antiOverload } = usePreferences();
  const prefersReducedMotion = useReducedMotion();
  const animateRoute = !antiOverload && !prefersReducedMotion;

  // Retour en haut à chaque changement de page.
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [pathname]);

  return (
    <div className={`flex min-h-screen flex-col ${antiOverload ? 'anti-overload' : ''}`}>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-deca-blue focus:px-4 focus:py-2 focus:text-white"
      >
        Aller au contenu principal
      </a>
      <a
        href="#navigation-principale"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-16 focus:z-[200] focus:rounded-lg focus:bg-deca-blue focus:px-4 focus:py-2 focus:text-white"
      >
        Aller à la navigation
      </a>
      <a
        href="#pied-de-page"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-28 focus:z-[200] focus:rounded-lg focus:bg-deca-blue focus:px-4 focus:py-2 focus:text-white"
      >
        Aller au pied de page
      </a>
      <Header />
      <main id="contenu" className={`flex-1 ${simpleMode ? 'text-[1.05rem]' : ''}`} tabIndex={-1}>
        <motion.div
          key={pathname}
          initial={animateRoute ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={animateRoute ? { duration: 0.2, ease: 'easeOut' } : { duration: 0 }}
        >
          <Outlet />
        </motion.div>
      </main>
      <Footer />
      <AccessibilityHelp />
    </div>
  );
}
