const requiredVars = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];

const validateEnv = () => {
  const missing = requiredVars.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (!["development", "production", "test"].includes(process.env.NODE_ENV || "development")) {
    throw new Error("NODE_ENV must be development, production, or test");
  }

  if ((process.env.JWT_SECRET || "").length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production-safe deployments");
  }
};

module.exports = validateEnv;
