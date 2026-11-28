export function step(values, type, indices, description, metrics, result = null, payload = {}) {
  return {type, values:[...values], indices:[...indices], description, metrics:{...metrics}, result, payload:{...payload}};
}
