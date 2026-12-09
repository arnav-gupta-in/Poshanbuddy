// "Ask AI Nutrition Tutor" chat — multilingual, with voice input and read-aloud.
//
// VOICE / LANGUAGE NOTES (prototype):
//  * Voice-to-text uses the browser's built-in Web Speech API (SpeechRecognition / webkitSpeechRecognition).
//  * Text-to-speech uses the browser's built-in SpeechSynthesis API.
//  * Both are free and need no API keys, but language coverage depends on the browser/OS (Chrome is best).
//  * >>> LATER: for more reliable Indian-language speech and translation, replace `startListening()` and
//    >>> `speak()` below with calls to Bhashini (India's National Language Translation Mission —
//    >>> ASR / TTS / NMT pipelines) or Google Cloud Speech-to-Text / Text-to-Speech / Translation.
//    >>> The rest of the component (UI, state, API call) does not need to change.
//  * The answer itself comes from POST /api/ai/ask, which is currently a stub (see backend/src/routes/ai.js).
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { LANGUAGES } from '../lib/languages.js';
import { InlineError } from './ui.jsx';

const SpeechRecognitionImpl = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const VOICE_IN_OK = !!SpeechRecognitionImpl;
const VOICE_OUT_OK = !!synth && typeof window.SpeechSynthesisUtterance !== 'undefined';

const STARTERS = {
  'en-IN': ['How can I get my child to eat vegetables?', 'How much water should kids drink?', 'Are sweets and chips okay?'],
  'hi-IN': ['बच्चे को सब्जी कैसे खिलाएँ?', 'बच्चों को कितना पानी पीना चाहिए?', 'क्या मिठाई और चिप्स ठीक हैं?'],
  'kn-IN': ['ಮಕ್ಕಳಿಗೆ ತರಕಾರಿ ತಿನ್ನಿಸುವುದು ಹೇಗೆ?', 'ಮಕ್ಕಳು ಎಷ್ಟು ನೀರು ಕುಡಿಯಬೇಕು?', 'ಸಿಹಿ ಮತ್ತು ಚಿಪ್ಸ್ ಸರಿಯೇ?'],
  'te-IN': ['పిల్లలకు కూరగాయలు ఎలా తినిపించాలి?', 'పిల్లలు ఎంత నీరు తాగాలి?', 'స్వీట్లు, చిప్స్ మంచివేనా?'],
  'ta-IN': ['குழந்தைகளுக்கு காய்கறி சாப்பிட வைப்பது எப்படி?', 'குழந்தைகள் எவ்வளவு தண்ணீர் குடிக்க வேண்டும்?', 'இனிப்பு, சிப்ஸ் சரியா?'],
  'mr-IN': ['मुलांना भाज्या कशा खाऊ घालाव्यात?', 'मुलांनी किती पाणी प्यावे?', 'मिठाई आणि चिप्स चालतात का?'],
  'bn-IN': ['শিশুকে সবজি খাওয়াব কীভাবে?', 'শিশুদের কতটা পানি খাওয়া উচিত?', 'মিষ্টি আর চিপস কি ঠিক?'],
};

const STT_ERRORS = {
  'not-allowed': 'Microphone access was blocked. Please allow the microphone in your browser, or type your question instead.',
  'service-not-allowed': 'Microphone access was blocked. Please allow the microphone in your browser, or type your question instead.',
  'no-speech': "We didn't hear anything. Tap the microphone and try again — or type your question.",
  'language-not-supported': 'Voice input is not available for this language on your browser. Please try Chrome, or type your question.',
  'audio-capture': 'No microphone was found on this device. You can type your question instead.',
  network: 'Voice input needs an internet connection. Please check your connection or type your question.',
};

export default function AiTutor({ childId, defaultLanguage = 'en-IN' }) {
  const [lang, setLang] = useState(() => localStorage.getItem('pb_ai_lang') || defaultLanguage);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [voices, setVoices] = useState([]);
  const recRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('pb_ai_lang', lang);
  }, [lang]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  // Voices load asynchronously in most browsers.
  useEffect(() => {
    if (!VOICE_OUT_OK) return;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => synth.removeEventListener?.('voiceschanged', load);
  }, []);

  // Stop audio/mic when leaving the page.
  useEffect(
    () => () => {
      synth?.cancel();
      recRef.current?.abort?.();
    },
    []
  );

  const hasVoiceForLang = useMemo(() => {
    const base = lang.slice(0, 2).toLowerCase();
    return voices.some((v) => v.lang.toLowerCase().startsWith(base));
  }, [voices, lang]);

  // ---- Voice input (speech -> text) ----
  function startListening() {
    setError('');
    if (!VOICE_IN_OK) {
      setError('Voice input is not supported in this browser. Please use Chrome (or Edge), or type your question.');
      return;
    }
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SpeechRecognitionImpl();
    rec.lang = lang; // matched to the selected language
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setInput(text); // transcription populates the input box; the user reviews it, then sends
    };
    rec.onerror = (e) => setError(STT_ERRORS[e.error] || 'Voice input stopped unexpectedly. Please try again or type your question.');
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  // ---- Read aloud (text -> speech) ----
  function speak(msg) {
    setError('');
    if (!VOICE_OUT_OK) {
      setError('Read-aloud is not supported in this browser. Please try Chrome, or read the answer on screen.');
      return;
    }
    if (speakingId === msg.id) {
      synth.cancel();
      setSpeakingId(null);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(`${msg.text} ${msg.disclaimer || ''}`);
    u.lang = msg.lang; // matched to the language the answer was returned in
    const base = msg.lang.slice(0, 2).toLowerCase();
    const voice = voices.find((v) => v.lang.toLowerCase() === msg.lang.toLowerCase()) || voices.find((v) => v.lang.toLowerCase().startsWith(base));
    if (voice) u.voice = voice;
    else setError('No voice for this language is installed on your device, so the answer may sound unclear. Chrome on Android/desktop has the widest language support.');
    u.rate = 0.92;
    u.onend = () => setSpeakingId(null);
    u.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    synth.speak(u);
  }

  async function send(text) {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    setError('');
    setInput('');
    synth?.cancel();
    setSpeakingId(null);
    const id = Date.now();
    setMessages((m) => [...m, { id, role: 'user', text: q }]);
    setSending(true);
    try {
      const res = await api.post('/ai/ask', { question: q, child_id: childId || undefined, language: lang });
      const code = LANGUAGES.find((l) => l.short === res.language)?.code || lang;
      setMessages((m) => [...m, { id: id + 1, role: 'bot', text: res.answer, disclaimer: res.disclaimer, lang: code }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 bg-leaf-50 px-4 py-3">
        <div>
          <h3 className="font-bold text-ink-900">🤖 Ask the AI Nutrition Tutor</h3>
          <p className="text-xs text-ink-500">General educational guidance only — not medical advice.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-ink-700">Language</span>
          <select className="input !w-auto !py-1.5" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Chat language">
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="h-[22rem] space-y-3 overflow-y-auto bg-white p-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="py-4 text-center">
            <div className="text-4xl">🥗</div>
            <p className="mt-1 text-sm text-ink-500">Type, or tap the 🎤 microphone and speak your question in your own language.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {(STARTERS[lang] || STARTERS['en-IN']).map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-full border border-leaf-200 bg-leaf-50 px-3 py-1.5 text-sm text-leaf-800 hover:bg-leaf-100">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex justify-end animate-fadeUp">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-leaf-500 px-4 py-2.5 text-white">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="flex animate-fadeUp">
              <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-ink-100 px-4 py-3">
                <p className="text-ink-900 leading-relaxed" lang={m.lang}>{m.text}</p>
                {/* Visible disclaimer on EVERY answer, in the answer's language */}
                <p className="mt-2 border-t border-ink-300/50 pt-2 text-xs italic text-ink-500" lang={m.lang}>ℹ️ {m.disclaimer}</p>
                {VOICE_OUT_OK && (
                  <button onClick={() => speak(m)} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-leaf-700 shadow-sm hover:bg-leaf-50" aria-label={speakingId === m.id ? 'Stop reading aloud' : 'Read this answer aloud'}>
                    {speakingId === m.id ? '⏹️ Stop' : '🔊 Read aloud'}
                  </button>
                )}
              </div>
            </div>
          )
        )}
        {sending && <p className="text-sm text-ink-500 animate-pulse">Thinking…</p>}
        <div ref={endRef} />
      </div>

      <div className="space-y-2 border-t border-ink-100 p-3">
        <InlineError message={error} />
        {!VOICE_OUT_OK && <p className="text-xs text-ink-500">Read-aloud isn't available in this browser — try Chrome for the full voice experience.</p>}
        {VOICE_OUT_OK && voices.length > 0 && !hasVoiceForLang && (
          <p className="text-xs text-mango-700">Your device has no voice installed for this language, so read-aloud may sound unclear. You can still read the answer on screen.</p>
        )}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <button
            type="button"
            onClick={startListening}
            disabled={!VOICE_IN_OK}
            title={VOICE_IN_OK ? 'Speak your question' : 'Voice input is not supported in this browser — try Chrome'}
            aria-label={listening ? 'Stop recording' : 'Record your question by voice'}
            aria-pressed={listening}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl transition ${listening ? 'bg-berry-500 text-white animate-pulse' : 'bg-leaf-100 text-leaf-700 hover:bg-leaf-200'} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {listening ? '⏺' : '🎤'}
          </button>
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Listening… speak now' : 'Type or speak your question'}
            maxLength={500}
            aria-label="Your question"
            lang={lang}
          />
          <button className="btn-primary" disabled={sending || !input.trim()}>Send</button>
        </form>
        {!VOICE_IN_OK && <p className="text-xs text-ink-500">🎤 Voice input isn't supported in this browser. Please use Chrome or Edge, or type your question.</p>}
      </div>
    </div>
  );
}
