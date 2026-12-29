/** More than one of something. Words that already end in “s”, such as “drawers”, stay as they are. */
export const many = (word: string) => (/(?:ss|x|ch|sh)$/.test(word) ? `${word}es` : /s$/.test(word) ? word : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`)
