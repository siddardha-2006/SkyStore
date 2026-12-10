export const sendResponse = (res, statusCode, message, data = null, pagination = null) => {
  const payload = {
    success: statusCode < 400,
    message,
  };
  if (data !== null) payload.data = data;
  if (pagination !== null) payload.pagination = pagination;
  return res.status(statusCode).json(payload);
};
