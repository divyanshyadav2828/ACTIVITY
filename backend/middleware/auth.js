const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_session_key_123_activity_reports_token';

/**
 * General auth verification middleware
 */
const verifyToken = (req, res, next) => {
  let token = null;

  // Read token from Authorization header or cookies
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ message: 'No authentication token provided, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('JWT Verification Error:', error.message);
    res.status(401).json({ message: 'Invalid or expired token, authorization denied' });
  }
};

/**
 * Access control for Teachers or Admins
 */
const requireTeacher = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role === 'teacher' || req.user.role === 'admin') {
      next();
    } else {
      res.status(403).json({ message: 'Access Denied: Teacher role required' });
    }
  });
};

/**
 * Access control for Admins only
 */
const requireAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role === 'admin') {
      next();
    } else {
      res.status(403).json({ message: 'Access Denied: Admin role required' });
    }
  });
};

module.exports = {
  verifyToken,
  requireTeacher,
  requireAdmin,
  JWT_SECRET
};
