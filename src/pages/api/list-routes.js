import { readdir } from 'fs/promises';
import { join } from 'path';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiDir = join(process.cwd(), 'pages/api');
    const files = await readdir(apiDir);
    const routeFiles = files.filter(file => 
      file.endsWith('.js') && 
      !file.startsWith('_') && 
      !file.startsWith('[') &&
      file !== 'list-routes.js'
    );

    const routes = await Promise.all(routeFiles.map(async file => {
      const routeName = file.replace(/\.js$/, '');
      const url = `/api/${routeName}`;
      
      // Try to import the module to check if it's valid
      try {
        const module = await import(`./${file}`);
        return {
          route: routeName,
          url,
          hasHandler: !!module.default,
          methods: module.default ? ['GET', 'POST', 'PUT', 'DELETE'].filter(m => 
            typeof module.default === 'function' || 
            (typeof module.default === 'object' && module.default[m?.toLowerCase?.()])
          ) : []
        };
      } catch (error) {
        return {
          route: routeName,
          url,
          error: error.message,
          valid: false
        };
      }
    }));

    return res.status(200).json({
      success: true,
      routes,
      timestamp: new Date().toISOString(),
      nodeEnv: process.env.NODE_ENV,
      cwd: process.cwd(),
      apiDir
    });
  } catch (error) {
    console.error('Error listing routes:', error);
    return res.status(500).json({
      success: false,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}
