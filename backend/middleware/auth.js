import jwt from 'jsonwebtoken';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

// Role-based access control middleware
export const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.type !== role) {
      return res.status(403).json({ success: false, message: `Access denied: ${role} only.` });
    }
    next();
  };
};