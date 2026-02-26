import api from "./axios";

export const uploadFileApi = async (roomId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await api.post(`/upload/${roomId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });

  return data;
};
