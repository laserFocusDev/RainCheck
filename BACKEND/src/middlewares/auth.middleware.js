const { verifyToken } = require('../utils/jwt.util');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      code: 'MISSING_TOKEN',
      message: 'Authorization token required',
    });
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Invalid or expired token',
    });
  }

  req.user = decoded; // { userId, phone, iat, exp }
  next();
};

module.exports = { authenticate };