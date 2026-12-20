
import api from "./axios";

export const updateWeatherNotes = async (tripId, weatherNotes) => {
  const response = await api.patch(
    `/trips/${tripId}/weather-notes`,
    { weatherNotes }
  );

  return response.data;
};
