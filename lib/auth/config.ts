import 'server-only';

export type AdminCredentials = {
  username: string;
  passwordHash: string;
};

export function getAdminCredentialsOrNull(): AdminCredentials | null {
  const username =
    process.env.ADMIN_USERNAME?.trim() ?? process.env.ADMIN_EMAIL?.trim() ?? '';
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? '';

  if (!username || !passwordHash) {
    return null;
  }

  return {username, passwordHash};
}

export function getAdminCredentialsOrThrow(): AdminCredentials {
  const credentials = getAdminCredentialsOrNull();

  if (!credentials) {
    throw new Error(
      'ADMIN_USERNAME (or ADMIN_EMAIL) and ADMIN_PASSWORD_HASH must be configured.'
    );
  }

  return credentials;
}
