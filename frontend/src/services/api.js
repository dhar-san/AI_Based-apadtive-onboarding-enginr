import axios from "axios";

export async function analyze({ resumeFile, jdText, jdFile }) {
  const formData = new FormData();
  formData.append("resume", resumeFile);
  if (jdText && jdText.trim()) formData.append("jdText", jdText);
  if (jdFile) formData.append("jd", jdFile);

  const resp = await axios.post("/api/analyze", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return resp.data;
}

export async function getRoadmap(id) {
  const resp = await axios.get(`/api/roadmap/${id}`);
  return resp.data;
}

