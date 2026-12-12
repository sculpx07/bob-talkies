/*
 * Work that must happen while the person is still signed in, just before signing out
 * (e.g. this browser stops receiving their push notifications). Features register here so
 * AuthProvider does not need to know about them.
 */

type Hook = () => Promise<unknown>

const hooks = new Set<Hook>()

/** Runs `hook` before every sign-out. Returns a function that removes it. */
export function onBeforeSignOut(hook: Hook): () => void {
  hooks.add(hook)
  return () => hooks.delete(hook)
}

/** Lets each hook finish (at most `timeoutMs`); a failing hook never blocks signing out. */
export async function runBeforeSignOut(timeoutMs = 3000): Promise<void> {
  const timeout = new Promise((resolve) => setTimeout(resolve, timeoutMs))
  await Promise.race([Promise.allSettled([...hooks].map((h) => h())), timeout])
}
