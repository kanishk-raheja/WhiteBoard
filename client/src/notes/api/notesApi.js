import api from "../../api/axios";

export const getNotesDocumentApi = async (roomId) => {
  const { data } = await api.get(`/notes/${roomId}/document`);
  return data;
};

export const getNotesActivityApi = async (roomId) => {
  const { data } = await api.get(`/notes/${roomId}/activity`);
  return data;
};

export const getNotesPermissionsApi = async (roomId) => {
  const { data } = await api.get(`/notes/${roomId}/permissions`);
  return data;
};

export const updateNotesPermissionApi = async (roomId, userId, role) => {
  const { data } = await api.patch(`/notes/${roomId}/permissions/${userId}`, { role });
  return data;
};

export const setNotesLockApi = async (roomId, isLocked) => {
  const { data } = await api.patch(`/notes/${roomId}/lock`, { isLocked });
  return data;
};

export const restoreNotesVersionApi = async (roomId, logId) => {
  const { data } = await api.post(`/notes/${roomId}/restore/${logId}`);
  return data;
};

export const uploadRoomFileApi = async (roomId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post(`/upload/${roomId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data;
};
