const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects API routes by verifying the JWT stored in the HttpOnly cookie.
// Never trusts a userId from the request body or query string.
async function requireAuth(req, res, next) {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in first.',
      });
    }

    // Verify token signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch the user from MongoDB (excluding password hash)
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    // Attach verified user object to req so controllers know who made the request
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    });
  }
}

module.exports = requireAuth;
