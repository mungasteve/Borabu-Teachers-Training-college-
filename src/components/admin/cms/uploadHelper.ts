export async function uploadAdminFile(file: File): Promise<{ url: string; fileName: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data.asset?.url) {
    throw new Error(data.error || 'File upload failed.');
  }

  return { url: data.asset.url, fileName: data.asset.fileName };
}
