export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const clientId = (process.env.PRIMAX_GOOGLE_CALENDAR_CLIENT_ID ?? '').trim();
  return res.status(200).json({
    clientId: /^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId) ? clientId : null,
  });
}
