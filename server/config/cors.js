const normalizeOrigin = (value = "") => value.trim().replace(/\/+$/, "");

const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

const isOriginAllowed = (origin, allowedOrigins = getAllowedOrigins()) => {
  if (!origin) return true;
  return allowedOrigins.includes(normalizeOrigin(origin));
};

module.exports = {
  getAllowedOrigins,
  isOriginAllowed
};
