const FileUploadPanel = ({ files, onUpload }) => {
  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await onUpload(file);
    event.target.value = "";
  };

  return (
    <section className="min-h-24 p-3 lg:h-[30%] lg:min-h-0">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Files</h3>
        <label className="game-btn cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold">
          Upload
          <input type="file" onChange={handleFile} className="hidden" />
        </label>
      </div>
      <div className="space-y-1 overflow-y-auto text-sm">
        {!files.length ? <p className="text-xs text-cyan-100/55">No shared files yet.</p> : null}
        {files.map((file) => (
          <a
            key={file.id || file.url}
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="block truncate rounded-lg border border-cyan-500/20 bg-slate-900/55 px-2 py-1.5 text-cyan-200 underline decoration-dotted"
          >
            {file.originalName || file.name}
          </a>
        ))}
      </div>
    </section>
  );
};

export default FileUploadPanel;
