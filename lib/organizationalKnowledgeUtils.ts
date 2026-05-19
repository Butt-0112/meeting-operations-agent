/**
 * Convert data URL (base64) to File object
 */
async function dataUrlToFile(
  dataUrl: string,
  filename: string
): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const contentType = blob.type || "application/octet-stream";
  return new File([blob], filename, { type: contentType });
}

/**
 * Upload and extract organizational knowledge from documents
 * @param files - Array of file objects with {type, url, filename, mediaType}
 * @returns Promise with the extracted organizational knowledge
 */
export const uploadOrganizationalKnowledge = async (files: any[]) => {
  if (!files || files.length === 0) {
    throw new Error("No files provided");
  }

  try {
    const formData = new FormData();

    // Convert data URL files to actual File objects
    for (const file of files) {
      const properFile = await dataUrlToFile(file.url, file.filename);
      formData.append("files", properFile);
    }

    // Upload and extract organizational knowledge
    const response = await fetch("/api/onboarding", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to extract organizational knowledge");
    }

    const result = await response.json();
    console.log(
      "✓ Organizational knowledge extracted:",
      result.data
    );

    return result.data; // Return the saved organizational knowledge
  } catch (error) {
    console.error(
      "Error uploading organizational knowledge:",
      error
    );
    throw error;
  }
};
