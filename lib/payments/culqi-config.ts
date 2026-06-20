export function requireCulqiSecretKey() {
  const secretKey = process.env.CULQI_SECRET_KEY

  if (!secretKey) {
    throw new Error('Missing Culqi configuration. Set CULQI_SECRET_KEY server-side.')
  }

  return secretKey
}
