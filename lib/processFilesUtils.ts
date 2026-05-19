async function dataUrlToFile(dataUrl, filename) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const contentType = blob.type || "application/octet-stream";
  return new File([blob], filename, { type: contentType });
}
export const processFiles = async (files: any, meetingId?: string) => {
  if (files?.length > 0) {

    const formData = new FormData();
    for (const file of files) {
      // Convert the AI SDK file object → real File
      const properFile = await dataUrlToFile(file.url, file.filename);
      formData.append("files", properFile);
    }

    const response = await fetch("/api/file/upload", {
      method: "POST",
      body: formData,
    })

    const data = await response.json()
    console.log('uploaded files -> ', data?.results)
    const mappedFiles = data?.results?.map((file: any) => ({
      id: file.file._id,
      type: "file",
      url: file.file.blobUrl,
      mediaType: file.file.mimeType,
      filename: file.file.filename
    }));
    const process_res = await fetch('/api/process-files', {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ meetingId })
    })
    const processed_json = await process_res.json()
    console.log(processed_json.message)
    return mappedFiles
  }
}