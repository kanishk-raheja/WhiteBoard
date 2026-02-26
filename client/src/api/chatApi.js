import api from "./axios";

export const getChatMessagesApi = async (roomId) => {
  const { data } = await api.get(`/chat/${roomId}`);
  return data;
};
