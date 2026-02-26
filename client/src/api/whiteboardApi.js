import api from "./axios";

export const getWhiteboardSessionApi = async (roomId) => {
  const { data } = await api.get(`/whiteboard/${roomId}`);
  return data;
};

export const saveWhiteboardSessionApi = async (roomId, payload) => {
  const { data } = await api.put(`/whiteboard/${roomId}`, payload);
  return data;
};
