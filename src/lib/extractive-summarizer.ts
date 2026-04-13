const STOP_WORDS = new Set([
  'the','is','at','which','on','a','an','and','or','but','in','with','to',
  'for','of','not','no','can','had','have','was','were','are','be','been',
  'being','do','does','did','will','would','shall','should','may','might',
  'must','need','this','that','these','those','i','me','my','myself','we',
  'our','ours','ourselves','you','your','yours','yourself','yourselves',
  'he','him','his','himself','she','her','hers','herself','it','its',
  'itself','they','them','their','theirs','themselves','what','whom',
  'when','where','why','how','all','each','every','both','few','more',
  'most','other','some','such','than','too','very','just','because',
  'as','until','while','about','between','through','during','before',
  'after','above','below','from','up','down','out','off','over','under',
  'again','further','then','once','here','there','so','if','by','also',
]);

function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, '. ')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 10);
}

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
}

function computeWordFrequency(words: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const w of words) {
    if (!STOP_WORDS.has(w) && w.length > 2) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }
  }
  // Normalize
  const max = Math.max(...freq.values(), 1);
  for (const [k, v] of freq) freq.set(k, v / max);
  return freq;
}

function scoreSentence(sentence: string, freq: Map<string, number>): number {
  const words = tokenize(sentence);
  if (words.length === 0) return 0;
  let score = 0;
  for (const w of words) score += freq.get(w) || 0;
  return score / Math.sqrt(words.length); // normalize by length
}

export function extractiveSummarize(text: string, ratio: number = 0.3): string {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return '';
  
  const allWords = tokenize(text);
  const freq = computeWordFrequency(allWords);
  
  const scored = sentences.map((s, i) => ({ sentence: s, score: scoreSentence(s, freq), index: i }));
  scored.sort((a, b) => b.score - a.score);
  
  const numSentences = Math.max(1, Math.ceil(sentences.length * ratio));
  const selected = scored.slice(0, numSentences);
  
  // Preserve original order
  selected.sort((a, b) => a.index - b.index);
  
  return selected.map(s => s.sentence).join(' ');
}
