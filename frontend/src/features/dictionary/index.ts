export { default as ClickableText } from "./components/ClickableText";
export { default as LookupWord } from "./components/LookupWord";
export { default as MeaningActions } from "./components/MeaningActions";
export { default as PronunciationButtons } from "./components/PronunciationButtons";
export { default as WordCard } from "./components/WordCard";
export { default as WordSourceProvider } from "./components/WordSourceProvider";
export { isWordNotFound, useDictionarySearch, useWordLookup } from "./hooks";
export type { Accent, Meaning, MeaningGroup, Pronunciation, WordView } from "./types";
export { audioOf, displayGroups, mainPronunciation, normalizeWord, playPronunciation, saveableEntry, splitWords } from "./utils";
