// Simple test endpoint to verify API is working
export default function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ 
      status: 'API is working',
      timestamp: new Date().toISOString()
    });
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}
