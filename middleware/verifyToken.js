
const { getDB } = require("../config/db");

let JWKS;

const getJWKS = async () => {
  if (!JWKS) {
    const { createRemoteJWKSet } = await import("jose");

    JWKS = createRemoteJWKSet(
      new URL(`${process.env.BETTER_AUTH_URL}/api/auth/jwks`)
    );
  }

  return JWKS;
};

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Unauthorized access",
      });
    }

    const token = authHeader.split(" ")[1];
    const { jwtVerify } = await import("jose");
    const jwks = await getJWKS();

    const { payload } = await jwtVerify(token, jwks, {
      issuer: process.env.BETTER_AUTH_URL,
      audience: process.env.BETTER_AUTH_URL,
    });

    if (!payload.sub || !payload.role) {
      return res.status(401).json({
        message: "Invalid authentication token",
      });
    }

    // Get the latest user information from MongoDB
    const db = getDB();

    const userFilter = {
      $or: [
        { _id: payload.sub },
        ...(require("mongodb").ObjectId.isValid(payload.sub)
          ? [{ _id: new (require("mongodb").ObjectId)(payload.sub) }]
          : []),
        { id: payload.sub },
      ],
    };

    const user = await db.collection("user").findOne(userFilter);

    if (!user) {
      return res.status(401).json({
        message: "User account not found",
      });
    }

    if (user.isBlocked === true) {
      return res.status(403).json({
        message: "Your account has been blocked",
      });
    }

    // Always use the current database role, not the old JWT role
    req.user = {
      id: String(user._id || user.id),
      email: user.email,
      role: user.role,
      isBlocked: user.isBlocked === true,
    };

    next();
  } catch (error) {
    console.error("JWT verification failed:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

module.exports = verifyToken;
