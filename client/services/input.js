export const LIMITS = Object.freeze({ size: 100, min: -999, max: 999 });
export function validateArray(values) {
  if (!Array.isArray(values) || !values.length || values.length > LIMITS.size)
    throw new Error('Введите от 1 до 100 чисел.');
  if (values.some(v => typeof v !== 'number' || !Number.isFinite(v) || v < LIMITS.min || v > LIMITS.max))
    throw new Error('Допустимы только числа от −999 до 999.');
  return [...values];
}
export function parseArray(text) {
  if (!text.trim()) throw new Error('Введите массив или нажмите «Сгенерировать».');
  const parts = text.trim().split(/[\s,;]+/);
  if (parts.some(p => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(p)))
    throw new Error('Разделяйте числа пробелами или запятыми. Дробную часть отделяйте точкой.');
  return validateArray(parts.map(Number));
}
export function validateTarget(value) {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim()))
    throw new Error('Укажите искомое число.');
  if (typeof value !== 'number' && typeof value !== 'string')
    throw new Error('Искомое число должно быть числом или числовой строкой.');
  const number = Number(value);
  if (!Number.isFinite(number) || number < LIMITS.min || number > LIMITS.max) throw new Error('Искомое число должно быть от −999 до 999.');
  return number;
}
export function generate(size, mode = 'random', random = Math.random) {
  if (!Number.isInteger(size) || size < 1 || size > LIMITS.size) throw new Error('Размер массива — целое число от 1 до 100.');
  const values = Array.from({length:size}, () => Math.floor(random() * 90) + 10);
  if (mode === 'ascending') values.sort((a,b) => a-b);
  if (mode === 'descending') values.sort((a,b) => b-a);
  if (mode === 'duplicates') return values.map(v => v % 5 * 10);
  return values;
}
