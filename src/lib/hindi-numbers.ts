const HINDI_NUMBER_WORDS: Record<string, number> = {
  ek: 1,
  aik: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  tin: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  chhe: 6,
  che: 6,
  chhah: 6,
  six: 6,
  saat: 7,
  sat: 7,
  seven: 7,
  aath: 8,
  ath: 8,
  eight: 8,
  nau: 9,
  no: 9,
  nine: 9,
  das: 10,
  ten: 10,
  gyarah: 11,
  barah: 12,
  terah: 13,
  chaudah: 14,
  pandrah: 15,
  solah: 16,
  satrah: 17,
  atharah: 18,
  unnis: 19,
  bees: 20,
  bis: 20,
  pachees: 25,
  tees: 30,
  chalis: 40,
  pachaas: 50,
  pachas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
  sau: 100,
  so: 100,
  hazaar: 1000,
  hazar: 1000,
};

/**
 * Normalizes Hindi/Hinglish number words in a transcript into digits.
 * Handles compound forms like "do sau" -> "200", "paanch sau" -> "500", "ek hazaar" -> "1000".
 */
export function normalizeHindiNumbers(input: string): string {
  const tokens = input.split(/\s+/);
  const result: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i];
    const clean = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    const num = HINDI_NUMBER_WORDS[clean];

    if (num !== undefined) {
      // Check if next token is sau (100) or hazaar (1000)
      if (i + 1 < tokens.length && num < 100) {
        const nextClean = tokens[i + 1].toLowerCase().replace(/[^a-z0-9]/g, '');
        if (nextClean === 'sau' || nextClean === 'so') {
          result.push(String(num * 100));
          i++;
          continue;
        }
        if (nextClean === 'hazaar' || nextClean === 'hazar') {
          result.push(String(num * 1000));
          i++;
          continue;
        }
      }
      result.push(String(num));
    } else {
      result.push(raw);
    }
  }

  return result.join(' ');
}

export function formatPaise(paise: number): string {
  const rupees = Math.round(paise) / 100;
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
