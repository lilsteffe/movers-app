export type Config = {
  companyName: string;
  companyPhone: string;
  staffPassword: string;
  baseUrl: string;
};

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  return value;
}

export function loadConfig(): Config {
  const staffPassword = requireEnv('STAFF_PASSWORD');
  if (staffPassword.length < 12) throw new Error('STAFF_PASSWORD must be at least 12 characters.');
  return {
    companyName: requireEnv('COMPANY_NAME'),
    companyPhone: requireEnv('COMPANY_PHONE'),
    staffPassword,
    baseUrl: new URL(requireEnv('BASE_URL')).origin,
  };
}
