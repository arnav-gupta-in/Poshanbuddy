// Languages offered in the AI tutor / food library. `code` is a BCP-47 tag used by the Web Speech API and sent to the backend.
export const LANGUAGES = [
  { code: 'en-IN', short: 'en', label: 'English' },
  { code: 'hi-IN', short: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'kn-IN', short: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'te-IN', short: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta-IN', short: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'mr-IN', short: 'mr', label: 'मराठी (Marathi)' },
  { code: 'bn-IN', short: 'bn', label: 'বাংলা (Bengali)' },
];
export const shortLang = (code) => (code || 'en').slice(0, 2).toLowerCase();
export const AVATARS = ['🦁', '🐯', '🐼', '🦊', '🐰', '🐘', '🐵', '🦄', '🐻', '🦋'];
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const fmtDay = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' });
