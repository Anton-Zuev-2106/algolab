import test from 'node:test';
import assert from 'node:assert/strict';
import {parseArray, validateArray, validateTarget, generate} from '../client/services/input.js';

test('[TC-14] D02: пробелы не превращаются в нулевую цель', () => {
  for (const value of [' ', '\t\n', '', null, undefined]) assert.throws(() => validateTarget(value));
});
test('[TC-15] D02: логические значения, массивы и объекты не являются целью', () => {
  for (const value of [false, true, [], [4], {}]) assert.throws(() => validateTarget(value));
});
test('[TC-16] Границы цели и корректные числовые строки', () => {
  for (const value of [-999, 0, 999, ' -2.5 ', '4']) assert.equal(validateTarget(value), Number(value));
  for (const value of [-1000, 1000, Infinity, NaN, 'три']) assert.throws(() => validateTarget(value));
});
test('[TC-17] Размер массива: 1 и 100 допустимы, 0 и 101 отклонены', () => {
  assert.deepEqual(validateArray([0]), [0]);
  assert.equal(validateArray(Array(100).fill(999)).length, 100);
  for (const values of [[], Array(101).fill(0), null, [true]]) assert.throws(() => validateArray(values));
});
test('[TC-18] Разделители, знаки и дробная точка сохраняют точные значения', () => {
  assert.deepEqual(parseArray(' -999; +0, .5 999 '), [-999, 0, 0.5, 999]);
  for (const text of ['1e3', '1.2.3', 'NaN', '--2']) assert.throws(() => parseArray(text));
});
test('[TC-19] Все режимы генерации и недопустимый размер', () => {
  const random = () => 0.5;
  assert.deepEqual(generate(3, 'random', random), [55, 55, 55]);
  assert.deepEqual(generate(3, 'duplicates', random), [0, 0, 0]);
  for (const size of [0, 101, 1.5, NaN]) assert.throws(() => generate(size));
});
