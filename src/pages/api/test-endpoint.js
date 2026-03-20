// Simple test endpoint to verify API routing
export default function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ 
      status: 'API is working',
      timestamp: new Date().toISOString(),
      files: ['send-email.js', 'test-email.js', 'test-endpoint.js']
    });
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}
