import { QuizQuestion } from '../types';

export type AnswerDetectionSource =
  | 'gabarito_explicit'
  | 'inline_marker'
  | 'text_match'
  | 'global_gabarito'
  | 'default_first';

export interface ParsedQuizQuestion extends QuizQuestion {
  detectedAnswerSource: AnswerDetectionSource;
  hasDetectedAnswer: boolean;
  confidence: number; // 0-100
  warnings: string[];
}

export interface LocalQuizParseResult {
  questions: ParsedQuizQuestion[];
  globalAnswersDetected: number;
  unparsedNotes: string[];
}

const LETTERS = ['a', 'b', 'c', 'd', 'e'] as const;

function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function normalizeInputText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();
}

function letterToIndex(letter: string): number {
  const idx = LETTERS.indexOf(letter.toLowerCase() as (typeof LETTERS)[number]);
  return idx >= 0 ? idx : -1;
}

/**
 * Splits a trailing "Gabarito:" section (e.g. "Gabarito:\n1 - B\n2 - C" or "Gabarito: 1-B, 2-A")
 * when parsing a batch of questions.
 */
function extractTrailingGlobalAnswers(text: string): {
  bodyText: string;
  answerMap: Record<number, { optionIndex: number; explanation?: string }>;
} {
  const answerMap: Record<number, { optionIndex: number; explanation?: string }> = {};
  const lines = text.split('\n');

  let gabaritoStartIdx = -1;
  for (let i = lines.length - 1; i >= 0; i--) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    const norm = stripAccents(trimmed);
    if (/^(gabarito|respostas|chave de respostas|gabarito oficial|respostas corretas)\b/.test(norm)) {
      gabaritoStartIdx = i;
      break;
    }
    // Stop searching backwards once we clearly hit a question option or question mark far above
    if (i < lines.length - 18) break;
  }

  if (gabaritoStartIdx === -1) {
    return { bodyText: text, answerMap };
  }

  const tailLines = lines.slice(gabaritoStartIdx).filter(l => l.trim());
  // If any line after gabaritoStartIdx looks like a question ('?') or an option ('a) ...', '(b) ...'),
  // it's an inline per-question answer followed by more questions, NOT a trailing global gabarito block!
  const containsMoreQuestionsOrOptions = tailLines.some((l, idx) => {
    if (idx === 0) return false;
    return (
      /\?\s*$/.test(l) ||
      /^\s*(?:\([a-e]\)|[a-e][).:\-])\s+\S/i.test(l)
    );
  });

  if (containsMoreQuestionsOrOptions) {
    return { bodyText: text, answerMap };
  }

  const tailText = lines.slice(gabaritoStartIdx).join('\n');
  // Match pairs like "1 - B", "1. C", "1) A", "Q1: D", "1-B (texto)" on the same line
  const pairRegex = /(?:^|[\n,;|\t ]+)(?:q(?:uest[ãa]o)?[ \t]*)?(\d{1,2})[ \t]*[-.):][ \t]*\(?([A-Ea-e])\)?(?=$|[\n,;|\s.\-–:])(?:[ \t]*[-–:][ \t]*([^\n,;]+))?/gi;
  let matchCount = 0;
  let match: RegExpExecArray | null;
  while ((match = pairRegex.exec(tailText)) !== null) {
    const qNum = parseInt(match[1], 10);
    const optIdx = letterToIndex(match[2]);
    if (!Number.isNaN(qNum) && qNum > 0 && optIdx >= 0) {
      matchCount++;
      answerMap[qNum] = {
        optionIndex: optIdx,
        explanation: match[3] ? match[3].trim() : undefined
      };
    }
  }

  if (matchCount >= 2) {
    return {
      bodyText: lines.slice(0, gabaritoStartIdx).join('\n').trim(),
      answerMap
    };
  }

  return { bodyText: text, answerMap };
}

/**
 * Expands inline options like:
 * "Qual a nota? A) Dó B) Ré C) Mi D) Fá Gabarito: B"
 * into clean separate lines without breaking normal prose.
 */
function expandInlineMarkers(block: string): string {
  const lines = block.split('\n');
  const expandedLines: string[] = [];

  for (const line of lines) {
    let working = line;

    // Split inline Answer/Explanation keywords onto their own line
    working = working.replace(
      /\s+(?=(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta|Op[cç][aã]o\s+correta|Correta|Resp\.?|Explica[cç][aã]o|Justificativa|Coment[aá]rio)\s*[:=\-])/gi,
      '\n'
    );

    // Check if the line contains at least A and B inline options
    const subLines = working.split('\n');
    for (const sub of subLines) {
      const hasInlineA = /(?:^|\s)(?:\(?[Aa]\)|[Aa][).:\-])\s+/.test(sub);
      const hasInlineB = /\s(?:\(?[Bb]\)|[Bb][).:\-])\s+/.test(sub);
      if (hasInlineA && hasInlineB) {
        const splitSub = sub
          .replace(/\s+(?=(?:\(?[A-Ea-e]\)|[A-Ea-e][).:\-])\s+)/g, '\n')
          .trim();
        expandedLines.push(...splitSub.split('\n'));
      } else {
        expandedLines.push(sub);
      }
    }
  }

  return expandedLines.join('\n');
}

/**
 * Splits a full text containing 1 or more questions into discrete blocks.
 */
function splitIntoQuestionBlocks(bodyText: string): Array<{ numberHint?: number; text: string }> {
  const lines = bodyText.split('\n');

  // Check if there are explicit lettered options across the text
  const hasLetterOptions = lines.some(l =>
    /^\s*(?:[\*\[\]✓✔xX\s]*)?(?:\([A-Ea-e]\)|[A-Ea-e][).:\-])\s+\S/.test(l)
  );

  // Detect explicit question headers like "1. ...", "1) ...", "Questão 1...", "Pergunta 2..."
  const headerLineIndices: Array<{ idx: number; num?: number }> = [];
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const explicitQ = trimmed.match(/^(?:(?:quest[ãa]o|pergunta)\s*(\d*)|q\s*(\d+))\s*[:.)\-]?\s+\S/i);
    if (explicitQ) {
      const qNumStr = explicitQ[1] || explicitQ[2];
      headerLineIndices.push({
        idx,
        num: qNumStr ? parseInt(qNumStr, 10) : undefined
      });
      return;
    }

    // Numbered question headers (e.g., "1. Qual...", "2) Qual...") when options are lettered or line looks like a question
    const numbered = trimmed.match(/^(\d{1,2})\s*[).\-]\s+\S/);
    if (numbered) {
      const prevBlankOrStart = idx === 0 || !lines[idx - 1].trim();
      const prevNorm = idx > 0 ? stripAccents(lines[idx - 1].trim()) : '';
      const afterAnswerOrOption =
        idx > 0 &&
        (/^(?:gabarito|resposta|correta|explicacao|justificativa|comentario)/.test(prevNorm) ||
          /^\s*(?:\([a-e]\)|[a-e][).:\-])/i.test(lines[idx - 1]));

      if (hasLetterOptions || prevBlankOrStart || afterAnswerOrOption || trimmed.includes('?')) {
        headerLineIndices.push({
          idx,
          num: parseInt(numbered[1], 10)
        });
      }
    }
  });

  if (headerLineIndices.length >= 2) {
    const blocks: Array<{ numberHint?: number; text: string }> = [];
    for (let i = 0; i < headerLineIndices.length; i++) {
      const start = headerLineIndices[i].idx;
      const end = i + 1 < headerLineIndices.length ? headerLineIndices[i + 1].idx : lines.length;
      const chunk = lines.slice(start, end).join('\n').trim();
      if (chunk) {
        blocks.push({ numberHint: headerLineIndices[i].num, text: chunk });
      }
    }
    return blocks;
  }

  // Fallback: split by double newlines if multiple blocks each look like they contain options or '?'
  const paragraphChunks = bodyText
    .split(/\n\s*\n+/)
    .map(c => c.trim())
    .filter(Boolean);

  if (paragraphChunks.length >= 2) {
    const chunksWithQuestionSignals = paragraphChunks.filter(chunk => {
      const chunkLines = chunk.split('\n').filter(l => l.trim());
      const hasOpts = chunkLines.some(l => /^\s*(?:\([A-Ea-e]\)|[A-Ea-e][).:\-])\s+/.test(l));
      return hasOpts || (chunkLines.length >= 3 && chunkLines[0].includes('?'));
    });

    if (chunksWithQuestionSignals.length >= 2) {
      return paragraphChunks.map((chunk, idx) => ({
        numberHint: idx + 1,
        text: chunk
      }));
    }
  }

  return [{ numberHint: headerLineIndices[0]?.num ?? 1, text: bodyText }];
}

function cleanOptionCorrectnessTags(rawOption: string): {
  cleaned: string;
  isMarkedCorrect: boolean;
} {
  let text = rawOption.trim();
  let isMarkedCorrect = false;

  // Leading correctness glyphs
  if (/^(?:[✓✔]|\[[xX]\]|\(\*\)|\*\s+)/.test(text)) {
    isMarkedCorrect = true;
    text = text.replace(/^(?:[✓✔]|\[[xX]\]|\(\*\)|\*\s+)/, '').trim();
  }

  // Trailing inline annotations like "(correta)", "[gabarito]", "- certa", "*", "✓"
  const trailingMarkerRegex =
    /(?:\s*[\(\[]\s*(?:corret[ao]|cert[ao]|gabarito|resposta(?:\s+correta)?|v|x)\s*[\)\]]|\s*[-–—]\s*(?:corret[ao]|cert[ao]|gabarito)\b|\s*[✓✔]|\s+\*|\*)$/i;

  while (trailingMarkerRegex.test(text)) {
    isMarkedCorrect = true;
    text = text.replace(trailingMarkerRegex, '').trim();
  }

  return { cleaned: text, isMarkedCorrect };
}

function findBestOptionByText(options: string[], answerHint: string): number {
  const normHint = stripAccents(answerHint).replace(/^[a-e][).:\-\s]+/, '').trim();
  if (!normHint) return -1;

  let bestIdx = -1;
  let bestScore = 0;

  options.forEach((opt, idx) => {
    const normOpt = stripAccents(opt);
    if (!normOpt) return;
    if (normOpt === normHint) {
      bestIdx = idx;
      bestScore = 1;
      return;
    }
    if (normOpt.includes(normHint) || normHint.includes(normOpt)) {
      const score = Math.min(normOpt.length, normHint.length) / Math.max(normOpt.length, normHint.length);
      if (score > bestScore && score >= 0.45) {
        bestScore = score;
        bestIdx = idx;
      }
      return;
    }

    // Token overlap similarity
    const hintTokens = new Set(normHint.split(/\s+/).filter(t => t.length > 1));
    const optTokens = new Set(normOpt.split(/\s+/).filter(t => t.length > 1));
    if (hintTokens.size > 0 && optTokens.size > 0) {
      let overlap = 0;
      hintTokens.forEach(t => {
        if (optTokens.has(t)) overlap++;
      });
      const score = overlap / Math.max(hintTokens.size, optTokens.size);
      if (score > bestScore && score >= 0.5) {
        bestScore = score;
        bestIdx = idx;
      }
    }
  });

  return bestIdx;
}

function parseSingleQuestionBlock(
  rawBlock: string,
  indexOffset: number,
  globalAnswer?: { optionIndex: number; explanation?: string }
): ParsedQuizQuestion | null {
  const expanded = expandInlineMarkers(rawBlock);
  const rawLines = expanded
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) return null;

  const questionLines: string[] = [];
  const extractedOptions: Array<{ text: string; letterIdx: number | null; markedCorrect: boolean }> = [];
  const explanationLines: string[] = [];

  let answerLetterIndex: number = -1;
  let answerTextHint = '';
  let inlineAnswerExplanation = '';
  let mode: 'stem' | 'options' | 'explanation' = 'stem';

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];

    // 1. Check Answer / Gabarito line
    const answerMatch = line.match(
      /^(?:gabarito|resposta(?:\s+correta)?|alternativa\s+correta|op[cç][aã]o\s+correta|correta|resp\.?)\s*[:=\-]\s*(.+)$/i
    );
    if (answerMatch) {
      const payload = answerMatch[1].trim();
      // Try matching letter e.g., "Letra B", "(c)", "B)", "B - Explicação", "B."
      const letterMatch = payload.match(/^(?:letra|alternativa|op[cç][aã]o)?\s*\(?([A-Ea-e])\)?(?:\b|[).:\-\s])(.*)$/i);
      if (letterMatch) {
        const idx = letterToIndex(letterMatch[1]);
        if (idx >= 0) {
          answerLetterIndex = idx;
        }
        const remainder = (letterMatch[2] || '').replace(/^[\s).:\-–—]+/, '').trim();
        if (remainder) {
          // Separate inline explanation after "Explicação:" if present
          const expInside = remainder.match(/^(?:explica[cç][aã]o|justificativa|motivo)\s*[:\-]\s*(.+)$/i);
          if (expInside) {
            inlineAnswerExplanation = expInside[1].trim();
          } else {
            answerTextHint = remainder;
          }
        }
      } else {
        answerTextHint = payload;
      }
      continue;
    }

    // 2. Check Explanation line
    const expMatch = line.match(
      /^(?:explica[cç][aã]o|justificativa|coment[aá]rio|obs(?:erva[cç][aã]o)?|motivo|resolu[cç][aã]o)\s*[:=\-]?\s*(.*)$/i
    );
    if (expMatch && i > 0) {
      mode = 'explanation';
      if (expMatch[1].trim()) {
        explanationLines.push(expMatch[1].trim());
      }
      continue;
    }

    if (mode === 'explanation') {
      explanationLines.push(line);
      continue;
    }

    // 3. Check explicit lettered option: "a) ...", "(b) ...", "C. ...", "*D) ...", "✓ a) ..."
    const letterOptMatch = line.match(
      /^(?:(?:\[([xX\s])\]|([✓✔\*]))\s*)?(?:\(([A-Ea-e])\)|([A-Ea-e])[).:\-])\s*(.+)$/
    );
    if (letterOptMatch) {
      const leadCheck = Boolean(
        (letterOptMatch[1] && letterOptMatch[1].toLowerCase() === 'x') || letterOptMatch[2]
      );
      const letter = (letterOptMatch[3] || letterOptMatch[4] || '').toLowerCase();
      const { cleaned, isMarkedCorrect } = cleanOptionCorrectnessTags(letterOptMatch[5]);
      if (cleaned) {
        extractedOptions.push({
          text: cleaned,
          letterIdx: letterToIndex(letter),
          markedCorrect: leadCheck || isMarkedCorrect
        });
        mode = 'options';
        continue;
      }
    }

    // 4. Check bullet / checkbox option: "- ...", "• ...", "[x] ...", "[ ] ..."
    const bulletOptMatch = line.match(/^(?:(\[[xX\s]\])|([✓✔•\-\*]))\s+(.+)$/);
    if (bulletOptMatch && (questionLines.length > 0 || i > 0)) {
      const leadCheck = Boolean(
        (bulletOptMatch[1] && bulletOptMatch[1].toLowerCase() === '[x]') ||
          bulletOptMatch[2] === '✓' ||
          bulletOptMatch[2] === '✔' ||
          bulletOptMatch[2] === '*'
      );
      const { cleaned, isMarkedCorrect } = cleanOptionCorrectnessTags(bulletOptMatch[3]);
      if (cleaned) {
        extractedOptions.push({
          text: cleaned,
          letterIdx: null,
          markedCorrect: leadCheck || isMarkedCorrect
        });
        mode = 'options';
        continue;
      }
    }

    // 5. Check numbered option ONLY if we already have a stem line (and not the first question header line)
    if (i > 0 && questionLines.length > 0) {
      const numOptMatch = line.match(/^(\d{1,2})\s*[).\-]\s+(.+)$/);
      if (numOptMatch) {
        const { cleaned, isMarkedCorrect } = cleanOptionCorrectnessTags(numOptMatch[2]);
        if (cleaned) {
          extractedOptions.push({
            text: cleaned,
            letterIdx: null,
            markedCorrect: isMarkedCorrect
          });
          mode = 'options';
          continue;
        }
      }
    }

    // 6. Plain lines: either part of question stem or continuation of options/unmarked options
    if (mode === 'options' && extractedOptions.length > 0) {
      // Continuation line of last option unless it looks like a new unlabeled option? No, append only if not blank
      const last = extractedOptions[extractedOptions.length - 1];
      last.text = `${last.text} ${line}`.trim();
    } else {
      questionLines.push(line);
    }
  }

  // Fallback for "unmarked options": e.g., line 1 is question (ends with '?' or ':') and lines 2..N are concise options
  if (extractedOptions.length === 0 && questionLines.length >= 3) {
    const stemBreakIdx = questionLines.findIndex(l => l.endsWith('?') || l.endsWith(':'));
    const splitAt = stemBreakIdx >= 0 && stemBreakIdx < questionLines.length - 2 ? stemBreakIdx + 1 : 1;
    const stemPart = questionLines.slice(0, splitAt);
    const candidateOptions = questionLines.slice(splitAt);
    if (candidateOptions.length >= 2 && candidateOptions.length <= 5) {
      questionLines.length = 0;
      questionLines.push(...stemPart);
      candidateOptions.forEach(optLine => {
        const { cleaned, isMarkedCorrect } = cleanOptionCorrectnessTags(optLine);
        if (cleaned) {
          extractedOptions.push({
            text: cleaned,
            letterIdx: null,
            markedCorrect: isMarkedCorrect
          });
        }
      });
    }
  }

  // Clean question stem numbering ("1. ", "Questão 2: ", etc.)
  let questionStem = questionLines.join(' ').trim();
  questionStem = questionStem
    .replace(/^(?:(?:quest[ãa]o|pergunta)\s*\d*|q\s*\d+)\s*[:.)\-]?\s*/i, '')
    .replace(/^\d{1,2}\s*[).\-]\s+/, '')
    .trim();

  if (!questionStem && extractedOptions.length === 0) {
    return null;
  }

  const finalOptions = extractedOptions.map(o => o.text).slice(0, 5);
  const warnings: string[] = [];

  if (finalOptions.length < 2) {
    warnings.push('Poucas alternativas identificadas; complete as opções antes de salvar.');
    while (finalOptions.length < 4) {
      finalOptions.push(`Alternativa ${finalOptions.length + 1}`);
    }
  }

  // Determine correctOptionIndex priority:
  // 1. Explicit Gabarito letter in block (if within extractedOptions bounds)
  // 2. Inline marker on option (e.g. "(correta)", "*", "✓")
  // 3. Global trailing gabarito for this question number
  // 4. Text match from Gabarito hint (e.g. "Resposta: Dó maior")
  // 5. Fallback to 0 with warning
  let correctOptionIndex = -1;
  let detectedAnswerSource: AnswerDetectionSource = 'default_first';
  let hasDetectedAnswer = false;

  const inlineMarkedIdx = extractedOptions.findIndex(o => o.markedCorrect);

  if (answerLetterIndex >= 0 && answerLetterIndex < finalOptions.length) {
    // Also map via explicit letterIdx if options were out of order or missing a letter
    const matchingByLetter = extractedOptions.findIndex(o => o.letterIdx === answerLetterIndex);
    correctOptionIndex = matchingByLetter >= 0 ? matchingByLetter : answerLetterIndex;
    detectedAnswerSource = 'gabarito_explicit';
    hasDetectedAnswer = true;
  } else if (inlineMarkedIdx >= 0 && inlineMarkedIdx < finalOptions.length) {
    correctOptionIndex = inlineMarkedIdx;
    detectedAnswerSource = 'inline_marker';
    hasDetectedAnswer = true;
  } else if (globalAnswer && globalAnswer.optionIndex >= 0 && globalAnswer.optionIndex < finalOptions.length) {
    const matchingByLetter = extractedOptions.findIndex(o => o.letterIdx === globalAnswer.optionIndex);
    correctOptionIndex = matchingByLetter >= 0 ? matchingByLetter : globalAnswer.optionIndex;
    detectedAnswerSource = 'global_gabarito';
    hasDetectedAnswer = true;
  } else if (answerTextHint) {
    const matchedIdx = findBestOptionByText(finalOptions, answerTextHint);
    if (matchedIdx >= 0) {
      correctOptionIndex = matchedIdx;
      detectedAnswerSource = 'text_match';
      hasDetectedAnswer = true;
    }
  }

  // Build explanation
  let explanation = explanationLines.join(' ').trim();
  if (!explanation && inlineAnswerExplanation) {
    explanation = inlineAnswerExplanation;
  }
  if (!explanation && answerTextHint && detectedAnswerSource === 'gabarito_explicit') {
    // Only use answerTextHint as explanation if it isn't just duplicating the chosen option's text
    const chosenOptNorm = stripAccents(finalOptions[correctOptionIndex] || '');
    const hintNorm = stripAccents(answerTextHint);
    if (hintNorm && hintNorm !== chosenOptNorm && !chosenOptNorm.includes(hintNorm)) {
      explanation = answerTextHint;
    }
  }
  if (!explanation && globalAnswer?.explanation) {
    explanation = globalAnswer.explanation;
  }

  if (!hasDetectedAnswer) {
    correctOptionIndex = 0;
    warnings.push('Gabarito não identificado no texto — confira a alternativa correta selecionada.');
  }

  let confidence = 45;
  if (questionStem) confidence += 20;
  if (extractedOptions.length >= 3) confidence += 15;
  if (hasDetectedAnswer) confidence += 20;

  return {
    id: `q_${Date.now()}_${indexOffset}_${Math.random().toString(36).slice(2, 6)}`,
    question: questionStem || 'Pergunta sem enunciado identificado',
    options: finalOptions,
    correctOptionIndex,
    explanation,
    detectedAnswerSource,
    hasDetectedAnswer,
    confidence: Math.min(100, confidence),
    warnings
  };
}

/**
 * Local AI Smart Separator: parses raw pasted question(s) into structured
 * QuizQuestion objects (question stem, alternatives, answer key index, and explanation).
 */
export function parseQuizWithLocalAI(rawInput: string): LocalQuizParseResult {
  const normalized = normalizeInputText(rawInput);
  if (!normalized) {
    return {
      questions: [],
      globalAnswersDetected: 0,
      unparsedNotes: []
    };
  }

  const { bodyText, answerMap } = extractTrailingGlobalAnswers(normalized);
  const blocks = splitIntoQuestionBlocks(bodyText);

  const questions: ParsedQuizQuestion[] = [];
  const unparsedNotes: string[] = [];

  blocks.forEach((block, idx) => {
    const qNumber = block.numberHint ?? idx + 1;
    const globalAns = answerMap[qNumber] || answerMap[idx + 1];
    const parsed = parseSingleQuestionBlock(block.text, idx + 1, globalAns);
    if (parsed) {
      questions.push(parsed);
    } else {
      unparsedNotes.push(`Bloco ${idx + 1} não pôde ser interpretado.`);
    }
  });

  return {
    questions,
    globalAnswersDetected: Object.keys(answerMap).length,
    unparsedNotes
  };
}

/**
 * Checks if a single question input box contains pasted multi-line / formatted options or answer key
 * so we can offer one-click inline smart separation right inside each question card.
 */
export function looksLikeUnseparatedQuestionBlob(text: string): boolean {
  if (!text || text.length < 18) return false;
  const hasMultiline = text.includes('\n') && text.split('\n').filter(l => l.trim()).length >= 3;
  const hasInlineAB =
    /(?:^|\s)(?:\(?[Aa]\)|[Aa][).:\-])\s+\S/.test(text) &&
    /\s(?:\(?[Bb]\)|[Bb][).:\-])\s+\S/.test(text);
  const hasGabaritoTag = /\b(?:gabarito|resposta(?:\s+correta)?|alternativa\s+correta)\s*[:=\-]/i.test(text);

  return hasMultiline || hasInlineAB || hasGabaritoTag;
}
