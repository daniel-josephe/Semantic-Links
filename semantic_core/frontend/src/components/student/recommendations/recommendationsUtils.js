export const DEFAULT_ASSISTANT_MESSAGE = {
  role: 'assistant',
  content: 'Здравствуйте! Я помогу вам с поиском определений для терминов. Напишите интересующий вас термин.',
};

export const getTermsPrompt = (topic) => (
  `Верни список терминов по теме "${topic}".
Формат ответа: только термины, разделенные запятыми, без пояснений.
Пример: Термин1, Термин2, Термин3`
);

export const getBothubLinkTypeLabel = (type) => {
  switch (type) {
    case 'related': return 'Связанные термины';
    case 'synonym': return 'Синонимы';
    case 'antonym': return 'Антонимы';
    case 'example': return 'Примеры';
    case 'part_of': return 'Часть';
    case 'uses': return 'Использует';
    case 'cause': return 'Причина';
    case 'effect': return 'Следствие';
    default: return type;
  }
};

const normalizeName = (value) => value.trim().toLowerCase();

const levenshteinDistance = (a, b) => {
  const rows = a.length + 1;
  const columns = b.length + 1;
  const matrix = Array.from(
    { length: rows },
    () => Array(columns).fill(0)
  );

  for (let row = 0; row < rows; row += 1) matrix[row][0] = row;
  for (let column = 0; column < columns; column += 1) matrix[0][column] = column;

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      if (a[row - 1] === b[column - 1]) {
        matrix[row][column] = matrix[row - 1][column - 1];
      } else {
        matrix[row][column] = 1 + Math.min(
          matrix[row - 1][column],
          matrix[row][column - 1],
          matrix[row - 1][column - 1]
        );
      }
    }
  }

  return matrix[a.length][b.length];
};

export const findBestMatch = (input, options) => {
  if (!input || !Array.isArray(options) || options.length === 0) return null;

  const normalizedInput = normalizeName(input);

  const exactMatch = options.find(
    (option) => normalizeName(option.name) === normalizedInput
  );
  if (exactMatch) return exactMatch;

  const partialMatch = options.find(
    (option) => normalizeName(option.name).includes(normalizedInput)
  );
  if (partialMatch) return partialMatch;

  let bestMatch = null;
  let minimumDistance = 3;

  for (const option of options) {
    const distance = levenshteinDistance(
      normalizedInput,
      normalizeName(option.name)
    );

    if (distance < minimumDistance) {
      minimumDistance = distance;
      bestMatch = option;
    }
  }

  return bestMatch;
};
