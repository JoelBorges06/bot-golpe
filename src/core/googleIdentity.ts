import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client();

/**
 * True when Google signed this identity token for the given account.
 * The audience is not checked: it is the client ID that Apps Script creates by
 * itself for each project, and only the account owner can obtain such a token.
 */
export async function isGoogleAccount(token: string, address: string): Promise<boolean> {
  const expected = address.trim().toLowerCase();
  if (!token || !expected) return false;
  try {
    const payload = (await client.verifyIdToken({ idToken: token })).getPayload();
    return payload?.email_verified === true && payload.email?.toLowerCase() === expected;
  } catch {
    return false;
  }
}
