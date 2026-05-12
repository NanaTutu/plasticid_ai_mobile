import axios from "axios";

const API_URL =
  "https://plasticid.ohene.top/v1/predict?api_key=demo-key-123";

export const predictPlastic = async (image) => {
  try {
    const formData = new FormData();

    // detect file extension safely
    const fileName = image.uri.split("/").pop() || "plastic.jpg";
    const fileExtension = fileName.split(".").pop()?.toLowerCase();

    let mimeType = "image/jpeg";

    if (fileExtension === "png") {
      mimeType = "image/png";
    } else if (fileExtension === "jpg" || fileExtension === "jpeg") {
      mimeType = "image/jpeg";
    }

    formData.append("image", {
      uri: image.uri,
      name: fileName,
      type: mimeType,
    });

    const response = await axios.post(API_URL, formData, {
      headers: {
        Accept: "application/json",
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  } catch (error) {
    console.log(
      "Prediction API Error:",
      error?.response?.data || error.message
    );
    throw error;
  }
};