import sgMail from '@sendgrid/mail';

// Enable CORS
const allowCors = (handler) => async (req, res) => {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-V'
  );

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  return await handler(req, res);
};

async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { to, subject, text, html } = req.body;

    if (!to || !subject) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Initialize SendGrid with API key from environment variables
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    const msg = {
      to,
      from: process.env.SENDGRID_FROM_EMAIL || 'noreply@example.com',
      subject,
      text: text || 'No plain text content provided',
      html: html || `<p>${text || 'No HTML content provided'}</p>`,
    };

    // Send email using SendGrid
    const [response] = await sgMail.send(msg);
    
    console.log('Email sent successfully:', response.statusCode);
    
    return res.status(200).json({ 
      success: true, 
      messageId: response.headers['x-message-id'],
      statusCode: response.statusCode
    });
    
  } catch (error) {
    console.error('Error sending email:', error);
    
    // Log detailed error information
    if (error.response) {
      console.error('SendGrid error response body:', error.response.body);
    }
    
    return res.status(error.code || 500).json({ 
      success: false, 
      error: error.message || 'Failed to send email',
      details: error.response?.body?.errors || null
    });
  }
}

// Apply CORS to the handler
export default allowCors(handler);
