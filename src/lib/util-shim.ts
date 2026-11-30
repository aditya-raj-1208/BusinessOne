export function promisify<T extends (...args: never[]) => unknown>(fn: T) {
  return (...args: Parameters<T>): Promise<unknown> =>
    new Promise((resolve, reject) => {
      try {
        const callable = fn as unknown as (...a: unknown[]) => unknown;
        const result = callable(...args, (err: unknown, val: unknown) => {
          if (err) reject(err);
          else resolve(val);
        });
        if (result !== undefined) resolve(result);
      } catch (e) {
        reject(e);
      }
    });
}
