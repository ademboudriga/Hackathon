import { useEffect, useRef, useState } from 'react';
import { Send, Bot, User, Loader2, Volume2 } from 'lucide-react';
import { aiApi } from '../../api/endpoints';
import { usePreferences } from '../../context/PreferencesContext';

const SUGGESTIONS = [
  'Où se trouve la Tunisie ?',
  'Quelle combinaison pour une eau à 15°C ?',
  'Comment choisir ma première planche de surf ?',
  'Comment entretenir ma planche après une session ?',
  'Quelles précautions contre les UV ?'
];

/**
 * SurfCoachChat — Surf AI Coach : assistant conversationnel.
 * Utilise le catalogue, les conditions environnementales et, si fourni, le
 * contexte personnel (niveau, spot, score du jour, matériel du journal).
 * Mode fallback inclus.
 */
export default function SurfCoachChat({ height = 'h-[26rem]', profile = null, suggestions = SUGGESTIONS }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Bonjour ! Je peux répondre à vos questions sur des sujets variés, et vous aider aussi pour le surf et les produits du catalogue.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { speak, speechEnabled } = usePreferences();
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { role: 'user', content }]);
    setInput('');
    setLoading(true);
    try {
      const data = await aiApi.surfAssistant(content, history, profile);
      setMessages((m) => [...m, { role: 'assistant', content: data.text }]);
      speak(data.text);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Désolé, une erreur est survenue. Réessayez dans un instant.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className={`flex-1 space-y-4 overflow-y-auto p-4 ${height}`}>
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && (
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ocean-gradient text-white">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div className={`max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'bg-deca-blue text-white' : 'bg-deca-foam text-deca-deep dark:bg-white/10 dark:text-slate-100'}`}>
              {m.content}
              {m.role === 'assistant' && speechEnabled && (
                <button onClick={() => speak(m.content)} className="ml-2 inline-flex align-middle text-deca-blue dark:text-cyan-300" aria-label="Écouter ce message">
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            {m.role === 'user' && (
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-deca-deep text-white">
                <User className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-deca-deep/60 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Le coach rédige sa réponse…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-deca-deep/10 p-3 dark:border-white/10">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="chip text-deca-deep dark:text-slate-200" disabled={loading}>
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
          <label className="sr-only" htmlFor="coach-input">Votre question</label>
          <input
            id="coach-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez votre question…"
            className="input"
            disabled={loading}
          />
          <button type="submit" className="btn-primary" disabled={loading || !input.trim()} aria-label="Envoyer">
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
