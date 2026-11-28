import { validateTarget } from '../client/services/input.js';
// Контрольное воспроизведение D02. Не меняет файлы и базу данных.
try {
  console.log('Проверка цели false:', validateTarget(false));
} catch (error) {
  console.log('Ввод отклонён:', error.message);
}
