import React, { useCallback, useRef, useState } from 'react';
import ClientShell from '../components/ui/ClientShell';
import { Upload, X, Loader2, ImageIcon, AlertCircle } from 'lucide-react';
import { analyzeImages, ImageInferenceResult } from '../services/inferenceService';

const ACCEPTED = ['image/png', 'image/jpeg', 'image/jpg'];
const MAX_FILES = 10;

const AnalyzeImages: React.FC = () => {
    const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ImageInferenceResult[] | null>(null);

  
  const validateAndAdd = useCallback(
    (incoming: FileList | File[]) => {
      const list = Array.from(incoming);
      const valid = list.filter((f) => ACCEPTED.includes(f.type) || /\.(png|jpe?g)$/i.test(f.name));

      if (valid.length === 0) {
        setError('Please select PNG or JPG images only.');
        return;
      }

      const combined = [...files, ...valid].slice(0, MAX_FILES);
      if (files.length + valid.length > MAX_FILES) {
        setError(`Maximum ${MAX_FILES} images. Only the first ${MAX_FILES} were kept.`);
      } else {
        setError(null);
      }

      previews.forEach((url) => URL.revokeObjectURL(url));
      setFiles(combined);
      setPreviews(combined.map((f) => URL.createObjectURL(f)));
      setResults(null);
    },
    [files, previews]
  );

  const removeFile = (index: number) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
    setResults(null);
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError('Add at least one image.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeImages(files);
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ClientShell back>
      <main className="mx-auto max-w-4xl px-5 py-10">
        <h1 className="font-display text-3xl font-bold text-ink">Analyze images</h1>
        <p className="mt-1 text-ink-600">
          Add 1 to {MAX_FILES} PNG or JPG photos. You get one result per image.
        </p>

        <div
          className={`mt-6 rounded-2xl border-2 border-dashed p-10 text-center transition ${
            dragOver ? 'border-turf-500 bg-turf-50' : 'border-mist-300 bg-white'
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files.length) validateAndAdd(e.dataTransfer.files);
          }}
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-turf-100 text-turf-700">
            <Upload className="h-6 w-6" />
          </div>
          <p className="font-medium text-ink">Drop images here</p>
          <p className="mt-1 text-sm text-ink-600">PNG or JPG, up to {MAX_FILES} files</p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-4 rounded-lg bg-turf-600 px-4 py-2 text-sm font-semibold text-white hover:bg-turf-700"
          >
            Choose files
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && validateAndAdd(e.target.files)}
          />
        </div>

        {files.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-4">
            {files.map((file, i) => (
              <div key={`${file.name}-${i}`} className="relative">
                <img src={previews[i]} alt={file.name} className="h-24 w-24 rounded-xl border border-mist-300 object-cover" />
                <button
                  type="button"
                  onClick={() => removeFile(i)}
                  className="absolute -right-2 -top-2 rounded-full bg-ink p-1 text-white shadow"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
                <p className="mt-1 max-w-[6rem] truncate text-xs text-ink-600">{file.name}</p>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading || files.length === 0}
          onClick={handleSubmit}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-turf-600 py-3 text-sm font-semibold text-white hover:bg-turf-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-8"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing…
            </>
          ) : (
            `Analyze ${files.length || ''} image${files.length !== 1 ? 's' : ''}`
          )}
        </button>

        {results && results.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-display text-xl font-bold text-ink">Results</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((row) => (
                <div key={row.imageName} className="flex gap-4 rounded-xl border border-mist-300 bg-white p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-mist-200">
                    <ImageIcon className="h-6 w-6 text-ink-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{row.imageName}</p>
                    <p className="mt-1 text-sm text-turf-700">{row.result}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </ClientShell>
  );
};

export default AnalyzeImages;
