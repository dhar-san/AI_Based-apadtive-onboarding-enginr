const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

function looksLikePDF(file) {
  const n = file.originalname?.toLowerCase?.() || "";
  return file.mimetype === "application/pdf" || n.endsWith(".pdf");
}

function looksLikeDOCX(file) {
  const n = file.originalname?.toLowerCase?.() || "";
  return (
    file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    n.endsWith(".docx")
  );
}

async function extractTextFromUploadedFile(file) {
  if (!file?.buffer) throw new Error("Invalid uploaded file");

  if (looksLikePDF(file)) {
    const parsed = await pdfParse(file.buffer);
    return (parsed.text || "").trim();
  }

  if (looksLikeDOCX(file)) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return (result.value || "").trim();
  }

  // Allow plain text fallback (some browsers / OSes send text/plain)
  if (file.mimetype === "text/plain") {
    return file.buffer.toString("utf8").trim();
  }

  throw new Error(
    `Unsupported file type: mimetype=${file.mimetype}, filename=${file.originalname}`
  );
}

module.exports = { extractTextFromUploadedFile };

