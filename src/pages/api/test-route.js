// Simple test endpoint
export default function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ 
      message: 'Test endpoint is working',
      timestamp: new Date().toISOString()
    });
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}
