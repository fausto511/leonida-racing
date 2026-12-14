// Reads a failed Discord/Supabase login from the URL (Claude 14.12.2026, used by LoginErrorDialog.astro).
// Supabase puts the reason into the query (?error=…&error_code=…&error_description=…) and, in the
// implicit flow, sometimes into the hash. Known reasons from the auth logs (13./14.12.2026):
//   "Error getting user email from external provider"  -> Discord account without (verified) email
//   "Unverified email with discord. A confirmation email has been sent…" -> email not confirmed yet
//   over_email_send_rate_limit / "only request this after N seconds"   -> retried too fast
//   "OAuth state not found or expired" / bad_oauth_state               -> took too long / other browser
//   access_denied (user pressed Cancel on Discord)                     -> cancelled

export type LoginErrorKind = 'no_email' | 'unverified' | 'rate' | 'expired' | 'cancelled' | 'other';

const KEYS = ['error', 'error_code', 'error_description'];

function params(): URLSearchParams[] {
  const out = [new URLSearchParams(window.location.search)];
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.includes('error')) out.push(new URLSearchParams(hash));
  return out;
}

export function readLoginError(): LoginErrorKind | null {
  for (const p of params()) {
    if (!p.get('error') && !p.get('error_code') && !p.get('error_description')) continue;
    const error = (p.get('error') ?? '').toLowerCase();
    const text = `${p.get('error_code') ?? ''} ${p.get('error_description') ?? ''}`.toLowerCase();
    if (text.includes('getting user email')) return 'no_email';
    if (text.includes('unverified email') || text.includes('email_not_confirmed') || text.includes('confirmation email')) return 'unverified';
    if (text.includes('rate_limit') || text.includes('only request this after') || text.includes('too many')) return 'rate';
    if (text.includes('oauth_state') || text.includes('oauth state') || text.includes('flow_state') || text.includes('expired')) return 'expired';
    if (error === 'access_denied') return 'cancelled';
    return 'other';
  }
  return null;
}

/** Removes the error keys from query and hash so a reload or shared link does not show the dialog again. */
export function clearLoginError(): void {
  const url = new URL(window.location.href);
  for (const k of KEYS) url.searchParams.delete(k);
  if (url.hash.includes('error')) {
    const h = new URLSearchParams(url.hash.replace(/^#/, ''));
    for (const k of KEYS) h.delete(k);
    const rest = h.toString();
    url.hash = rest ? `#${rest}` : '';
  }
  history.replaceState(history.state, '', url.toString());
}

// COPY: Claude placeholder 14.12.2026, Codex review pending (DEC-0088).
export const LOGIN_ERROR_COPY: Record<LoginErrorKind, { title: string; text: string }> = {
  no_email: { title: "We couldn't log you in", text: "Your Discord account didn't share a verified email with us. Add and verify one in Discord (User Settings → My Account), then try again." },
  unverified: { title: "We couldn't log you in", text: "Your Discord email isn't verified yet. We sent a confirmation email to that address. Open the link in it, or verify your email in Discord (User Settings → My Account), then try again." },
  rate: { title: 'Please wait a moment', text: 'There were too many login attempts in a short time. Wait a minute, then try again.' },
  expired: { title: 'Your login timed out', text: 'The login took too long or was finished in another browser or app. Please try again in this browser.' },
  cancelled: { title: 'Login cancelled', text: 'The Discord login was cancelled. You can try again any time.' },
  other: { title: "We couldn't log you in", text: "Something went wrong with the Discord login. Please try again. If it keeps happening, let us know on Discord." },
};
