/**
 * Database connection settings (import-free, so scripts can use it too).
 *
 * - DATABASE_POOL_MAX: most connections one running copy of the app may open (default 10). The hosted
 *   1 GB database allows 22 in total, shared by the live site, the test site and, during a release, the
 *   old and new copy of each. Keep it at 4 or more: Payload holds one, and a save needs two at once.
 * - DATABASE_CA_CERT: certificate (PEM text) of the authority that signed the database's certificate.
 *   DigitalOcean signs with its own, which Node doesn't know, so its plain connection string is refused.
 *   With it set, the connection is encrypted and the server is verified.
 */
const poolMax = Number(process.env.DATABASE_POOL_MAX)

/** The driver lets sslmode in the address overrule the `ssl` option below, so it is taken out. */
const withoutSslMode = (connectionString: string) => {
  try {
    const url = new URL(connectionString)
    url.searchParams.delete('sslmode')
    return url.toString()
  } catch {
    return connectionString
  }
}

export const databasePool = () => {
  const connectionString = process.env.DATABASE_URL || ''
  // some dashboards store line breaks as the two characters \n
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n').trim()
  return {
    connectionString: ca ? withoutSslMode(connectionString) : connectionString,
    max: Number.isInteger(poolMax) && poolMax > 0 ? poolMax : 10,
    // fail with a clear error instead of waiting for minutes when the database can't be reached
    connectionTimeoutMillis: 15_000,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
  }
}
