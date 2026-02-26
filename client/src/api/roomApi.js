import api from "./axios";

export const createRoomApi = async () => {
  const { data } = await api.post("/rooms");
  return data;
};

export const joinRoomApi = async (roomId) => {
  const { data } = await api.post(`/rooms/join/${roomId}`);
  return data;
};

export const getRoomApi = async (roomId) => {
  const { data } = await api.get(`/rooms/${roomId}`);
  return data;
};

export const leaveRoomApi = async (roomId) => {
  const { data } = await api.post(`/rooms/leave/${roomId}`);
  return data;
};

export const getMyRoomsApi = async () => {
  const { data } = await api.get("/rooms");
  return data;
};
